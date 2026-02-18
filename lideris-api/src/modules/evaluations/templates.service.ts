import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, Document } from 'mongoose';
import {
  EvaluationTemplate,
  EvaluationTemplateDocument,
} from '@shared/schemas/evaluation-template.schema';
import {
  EvaluationCriterion,
  EvaluationCriterionDocument,
} from '@shared/schemas/evaluation-criterion.schema';
import { EvaluatableEntityType, EvaluationTemplateType } from '@shared/enum/evaluation.enum';
import {
  CreateEvaluationTemplateDto,
  UpdateEvaluationTemplateDto,
} from '@shared/dtos/evaluations/evaluation-template.dto';

@Injectable()
export class TemplatesService {
  private readonly logger = new Logger(TemplatesService.name);

  constructor(
    @InjectModel(EvaluationTemplate.name)
    private readonly templateModel: Model<EvaluationTemplateDocument>,
    @InjectModel(EvaluationCriterion.name)
    private readonly criterionModel: Model<EvaluationCriterionDocument>,
  ) {}

  /**
   * Create a new evaluation template
   */
  async createTemplate(
    createDto: CreateEvaluationTemplateDto,
    userId: string,
  ): Promise<EvaluationTemplateDocument> {
    try {
      this.logger.log(
        `Creating new template: ${createDto.name} for entity type: ${createDto.applicableEntityType}`,
      );

      // Validate total weight equals 100
      const totalWeight = createDto.criteria.reduce((sum, criterion) => sum + criterion.weight, 0);

      if (totalWeight !== 100) {
        throw new BadRequestException(
          `Total criteria weight must be 100. Current total: ${totalWeight}`,
        );
      }

      // Create criteria documents first
      const criteriaDocuments = await Promise.all(
        createDto.criteria.map(async (criterionData) => {
          const criterion = new this.criterionModel({
            ...criterionData,
            companyId: createDto.companyId,
          });

          this.logger.debug(`Creating criterion: ${criterionData.name}`);

          return await criterion.save();
        }),
      );

      // Create template with criteria references
      const template = new this.templateModel({
        name: createDto.name,
        description: createDto.description,
        applicableEntityType: createDto.applicableEntityType,
        criteria: criteriaDocuments.map((criterion) => new Types.ObjectId(criterion._id)),
        createdBy: new Types.ObjectId(userId),
        companyId: new Types.ObjectId(createDto.companyId),
        isActive: createDto.isActive ?? true,
        totalWeight: createDto.totalWeight ?? 100,
        type: createDto.type ?? EvaluationTemplateType.CUSTOM,
        tags: createDto.tags ?? [],
        version: '1.0.0',
      });

      const savedTemplate = await template.save();

      // Populate criteria for response
      await savedTemplate.populate('criteria');

      this.logger.log(`Template created successfully with ID: ${savedTemplate._id}`);

      return savedTemplate;
    } catch (error) {
      this.logger.error(`Error creating template: ${error.message}`, error.stack);
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Get all templates with optional filtering
   */
  async getTemplates(
    filters: {
      entityType?: string;
      companyId?: string;
      isActive?: boolean;
      type?: string;
      limit?: number;
      skip?: number;
    } = {},
  ): Promise<{ templates: EvaluationTemplateDocument[]; total: number }> {
    try {
      const query: any = {};

      if (filters.entityType) {
        query.applicableEntityType = filters.entityType;
      }

      if (filters.companyId) {
        query.companyId = new Types.ObjectId(filters.companyId);
      }

      if (filters.isActive !== undefined) {
        query.isActive = filters.isActive;
      }

      if (filters.type) {
        query.type = filters.type;
      }

      const total = await this.templateModel.countDocuments(query);

      const templates = await this.templateModel
        .find(query)
        .populate('criteria')
        .populate('createdBy', 'name email')
        .sort({ createdAt: -1 })
        .skip(filters.skip || 0)
        .limit(filters.limit || 20);

      return { templates, total };
    } catch (error) {
      this.logger.error(`Error getting templates: ${error.message}`, error.stack);
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Get templates by entity type
   */
  async getTemplatesByEntityType(entityType: string): Promise<EvaluationTemplateDocument[]> {
    try {
      this.logger.debug(`Getting templates for entity type: ${entityType}`);

      const templates = await this.templateModel
        .find({
          applicableEntityType: entityType,
          isActive: true,
        })
        .populate('criteria')
        // .populate('createdBy', 'name email')
        .sort({ createdAt: -1 });

      return templates;
    } catch (error) {
      this.logger.error(
        `Error getting templates for entity type ${entityType}: ${error.message}`,
        error.stack,
      );
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Get template by ID
   */
  async getTemplateById(templateId: string): Promise<EvaluationTemplateDocument> {
    try {
      const template = await this.templateModel
        .findById(templateId)
        .populate('criteria')
        .populate('createdBy', 'name email');

      if (!template) {
        throw new NotFoundException(`Template with ID ${templateId} not found`);
      }

      return template;
    } catch (error) {
      this.logger.error(`Error getting template ${templateId}: ${error.message}`, error.stack);
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Update an existing template
   */
  async updateTemplate(
    templateId: string,
    updateDto: UpdateEvaluationTemplateDto,
    userId: string,
  ): Promise<EvaluationTemplateDocument> {
    try {
      this.logger.log(`Updating template ${templateId}`);
      const existingTemplate = await this.templateModel.findById(templateId);

      if (!existingTemplate) {
        throw new NotFoundException(`Template with ID ${templateId} not found`);
      }
      // If criteria are being updated, validate that all criteria exist and get their total weight
      if (updateDto.criteria) {
        // Fetch all criteria by their IDs to validate they exist and calculate total weight
        const criteriaDocuments = await this.criterionModel.find({
          _id: { $in: updateDto.criteria },
        });

        if (criteriaDocuments.length !== updateDto.criteria.length) {
          throw new BadRequestException('One or more criteria IDs are invalid or do not exist');
        }

        // Validate total weight equals 100
        const totalWeight = criteriaDocuments.reduce((sum, criterion) => sum + criterion.weight, 0);

        if (totalWeight !== 100) {
          throw new BadRequestException(
            `Total criteria weight must be 100. Current total: ${totalWeight}`,
          );
        }

        // Update template version
        const newVersion = this.incrementVersion(existingTemplate.version);

        // Create update payload without criteria, then update criteria separately
        const { criteria: _, ...updateData } = updateDto;
        const updatePayload: any = { ...updateData };

        // Update template with new criteria IDs
        await this.templateModel.findByIdAndUpdate(
          templateId,
          {
            ...updatePayload,
            criteria: updateDto.criteria.map((id) => new Types.ObjectId(id)),
            version: newVersion,
            updatedAt: new Date(),
            updatedBy: new Types.ObjectId(userId),
          },
          { new: true },
        );

        const updatedTemplate = await this.templateModel
          .findById(templateId)
          .populate('criteria')
          .populate('createdBy', 'name email');

        this.logger.log(`Template ${templateId} updated successfully to version ${newVersion}`);

        return updatedTemplate;
      } else {
        // Update template version without criteria changes
        const newVersion = this.incrementVersion(existingTemplate.version);
        const updatedTemplate = await this.templateModel
          .findByIdAndUpdate(
            templateId,
            {
              ...updateDto,
              version: newVersion,
              updatedAt: new Date(),
              updatedBy: new Types.ObjectId(userId),
            },
            { new: true },
          )
          .populate('criteria')
          .populate('createdBy', 'name email');

        this.logger.log(`Template ${templateId} updated successfully to version ${newVersion}`);

        return updatedTemplate;
      }
    } catch (error) {
      this.logger.error(`Error updating template ${templateId}: ${error.message}`, error.stack);
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Soft delete a template
   */
  async deleteTemplate(templateId: string, userId: string, reason?: string): Promise<void> {
    try {
      this.logger.log(`Deleting template ${templateId}`);

      const template = await this.templateModel.findById(templateId);

      if (!template) {
        throw new NotFoundException(`Template with ID ${templateId} not found`);
      }

      await this.templateModel.findByIdAndUpdate(templateId, {
        isActive: false,
        deletedAt: new Date(),
        deletedBy: new Types.ObjectId(userId),
        deletionReason: reason,
      });

      this.logger.log(`Template ${templateId} deleted successfully`);
    } catch (error) {
      this.logger.error(`Error deleting template ${templateId}: ${error.message}`, error.stack);
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Duplicate a template
   */
  async duplicateTemplate(
    templateId: string,
    newName: string,
    userId: string,
  ): Promise<EvaluationTemplateDocument> {
    try {
      this.logger.log(`Duplicating template ${templateId} with new name: ${newName}`);
      const originalTemplate = await this.templateModel.findById(templateId).populate('criteria');

      if (!originalTemplate) {
        throw new NotFoundException(`Template with ID ${templateId} not found`);
      }

      // Create new criteria based on original
      const newCriteria = await Promise.all(
        (originalTemplate.criteria as any[]).map(async (criterion: any) => {
          const newCriterion = new this.criterionModel({
            name: criterion.name,
            description: criterion.description,
            weight: criterion.weight,
            type: criterion.type,
            options: criterion.options,
            required: criterion.required,
            minValue: criterion.minValue,
            maxValue: criterion.maxValue,
            instructions: criterion.instructions,
            category: criterion.category,
            companyId: criterion.companyId,
          });

          return await newCriterion.save();
        }),
      );

      // Create new template
      const duplicatedTemplate = new this.templateModel({
        name: newName,
        description: `${originalTemplate.description} (Duplicate)`,
        applicableEntityType: originalTemplate.applicableEntityType,
        criteria: newCriteria.map((criterion) => criterion._id),
        createdBy: new Types.ObjectId(userId),
        companyId: (originalTemplate as any).companyId,
        isActive: true,
        totalWeight: originalTemplate.totalWeight,
        type: EvaluationTemplateType.CUSTOM,
        tags: originalTemplate.tags,
        version: '1.0.0',
      });

      const savedTemplate = await duplicatedTemplate.save();

      await savedTemplate.populate('criteria');

      this.logger.log(`Template duplicated successfully with new ID: ${savedTemplate._id}`);

      return savedTemplate;
    } catch (error) {
      this.logger.error(`Error duplicating template ${templateId}: ${error.message}`, error.stack);
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Get template statistics
   */
  async getTemplateStats(companyId?: string): Promise<{
    totalTemplates: number;
    activeTemplates: number;
    templatesByEntityType: Record<string, number>;
    templatesByType: Record<string, number>;
  }> {
    try {
      const matchStage: any = {};

      if (companyId) {
        matchStage.companyId = new Types.ObjectId(companyId);
      }

      const [totalStats, entityTypeStats, typeStats] = await Promise.all([
        this.templateModel.aggregate([
          { $match: matchStage },
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              active: { $sum: { $cond: ['$isActive', 1, 0] } },
            },
          },
        ]),
        this.templateModel.aggregate([
          { $match: matchStage },
          {
            $group: {
              _id: '$applicableEntityType',
              count: { $sum: 1 },
            },
          },
        ]),
        this.templateModel.aggregate([
          { $match: matchStage },
          {
            $group: {
              _id: '$type',
              count: { $sum: 1 },
            },
          },
        ]),
      ]);

      const templatesByEntityType = entityTypeStats.reduce((acc, stat) => {
        acc[stat._id] = stat.count;

        return acc;
      }, {});

      const templatesByType = typeStats.reduce((acc, stat) => {
        acc[stat._id] = stat.count;

        return acc;
      }, {});

      return {
        totalTemplates: totalStats[0]?.total || 0,
        activeTemplates: totalStats[0]?.active || 0,
        templatesByEntityType,
        templatesByType,
      };
    } catch (error) {
      this.logger.error(`Error getting template stats: ${error.message}`, error.stack);
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Increment template version
   */
  private incrementVersion(currentVersion: string): string {
    const versionParts = currentVersion.split('.');
    const patch = parseInt(versionParts[2] || '0') + 1;

    return `${versionParts[0]}.${versionParts[1]}.${patch}`;
  }
}

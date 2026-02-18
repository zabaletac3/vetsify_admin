import { HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { Product, ProductDocument } from '@shared/schemas/product.schema';
import PaginationDto from '@shared/dtos/pagination.dto';
import { CreateInventoryDto } from '@shared/dtos/inventory/create-inventory.dto';
import { UpdateInventoryDto } from '@shared/dtos/inventory/update-inventory.dto';
import { InventoryMovementDto } from '@shared/dtos/inventory/inventory-movement.dto';
import { FilterMovementDto } from '@shared/dtos/inventory/filter-movement.dto';
import { InventoryLots, InventoryLotsDocument } from '@shared/schemas/inventory-lots.schema';

import {
  Inventory,
  InventoryDocument,
  InventoryMovement,
  InventoryMovementDocument,
} from '../../shared/schemas/inventory.schema';

import { MovementType } from './inventory.enum';
import { InventoryMovementService } from './inventory-movement.service';

@Injectable()
export class InventoryService {
  constructor(
    @InjectModel(Inventory.name)
    private inventoryModel: Model<InventoryDocument>,
    @InjectModel(Product.name)
    private productModel: Model<ProductDocument>,
    @InjectModel(InventoryMovement.name)
    private movementModel: Model<InventoryMovementDocument>,
    @InjectModel(InventoryLots.name)
    private inventoryLotsModel: Model<InventoryLotsDocument>,
    private readonly inventoryMovementService: InventoryMovementService,
  ) {}

  /**
   * Creates a new inventory item for a product
   * @param createInventoryDto - The DTO containing the inventory data
   * @returns The created inventory item
   * @throws NotFoundException if the product is not found
   * @throws Error if the inventory already exists for the product
   */
  async create(createInventoryDto: CreateInventoryDto): Promise<Inventory> {
    try {
      const product = await this.validExistingProductAndInventory(
        String(createInventoryDto.productId),
      );

      if (product.requiresBatch) {
        const createdInventoryLots = new this.inventoryLotsModel({
          ...createInventoryDto,
          quantity: createInventoryDto.stock,
          expirationDate: createInventoryDto.batchExpirationDate,
        });

        await createdInventoryLots.save();
      }

      const createdInventory = new this.inventoryModel({
        ...createInventoryDto,
        stock: createInventoryDto.stock || 0,
        available: createInventoryDto.stock || 0,
      });

      const inventory = await createdInventory.save();

      // const inventoryProcessed = await this.processMovement({
      //   productId: createInventoryDto.productId.toString(),
      //   type: MovementType.In,
      //   quantity: createInventoryDto.stock,
      //   performedBy: 'system',
      //   movementDate: new Date(),
      // });

      const inventoryProcessed = new this.movementModel({
        ...createInventoryDto,
        type: MovementType.In,
        quantity: createInventoryDto.stock,
        performedBy: 'system',
        movementDate: new Date(),
        reason: createInventoryDto.stock === 0 ? 'Initial stock empty' : 'Initial stock filled',
      });

      console.log('Inventory Processed', inventoryProcessed);

      await inventoryProcessed.save();

      return inventory;
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Finds all inventory items
   * @returns All inventory items
   */
  async findAll(): Promise<Inventory[]> {
    try {
      return this.inventoryModel.find().populate('productId').exec();
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Finds an inventory item by ID
   * @param id - The ID of the inventory item
   * @returns The inventory item
   * @throws NotFoundException if the inventory item is not found
   */
  async findOne(id: string): Promise<Inventory> {
    try {
      const inventory = await this.inventoryModel
        .findById(id)
        .populate('productId')
        .populate('movementHistory');

      if (!inventory) {
        throw new NotFoundException(`Inventory with ID ${id} not found`);
      }

      return inventory;
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Finds an inventory item by product ID
   * @param productId - The ID of the product
   * @returns The inventory item
   * @throws NotFoundException if the inventory item is not found
   */
  async findByProductId(productId: string): Promise<Inventory> {
    try {
      await this.findProductById(productId);

      const inventory = await this.inventoryModel
        .findOne({ productId })
        .populate('productId')
        .populate('movementHistory')
        .populate('lots');

      if (!inventory) {
        throw new NotFoundException(`Inventory for product ID ${productId} not found`);
      }

      return inventory;
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Finds all movements by product ID
   * @param productId - The ID of the product
   * @returns All movements by product ID
   */
  // async findMovementsByProductId(productId: string): Promise<InventoryMovement[]> {
  //   try {
  //     const inventory = await this.inventoryModel
  //       .findOne({ productId })
  //       .populate('productId')
  //       .exec();

  //     if (!inventory) {
  //       throw new NotFoundException(`Inventory for product ID ${productId} not found`);
  //     }

  //     return inventory.movementHistory;
  //   } catch (error) {
  //     throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
  //   }
  // }

  /**
   * Updates an inventory item
   * @param id - The ID of the inventory item
   * @param updateInventoryDto - The DTO containing the inventory data
   * @returns The updated inventory item
   */
  async update(id: string, updateInventoryDto: UpdateInventoryDto): Promise<Inventory> {
    try {
      const inventory = await this.inventoryModel
        .findByIdAndUpdate(
          id,
          {
            ...updateInventoryDto,
          },
          { new: true },
        )
        .populate('productId')
        .exec();

      if (!inventory) {
        throw new NotFoundException(`Inventory with ID ${id} not found`);
      }

      return inventory;
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Removes an inventory item
   * @param id - The ID of the inventory item
   * @throws NotFoundException if the inventory item is not found
   */
  async remove(id: string): Promise<void> {
    try {
      const result = await this.inventoryModel.deleteOne({ _id: id }).exec();

      if (result.deletedCount === 0) {
        throw new NotFoundException(`Inventory with ID ${id} not found`);
      }
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Processes an inventory movement
   * @param movementDto - The DTO containing the inventory movement data
   * @returns The updated inventory item
   * @throws NotFoundException if the inventory item is not found
   */
  async processMovement(
    movementDto: InventoryMovementDto,
    user: string,
  ) /* : Promise<Inventory> */ {
    try {
      return this.inventoryMovementService.processMovement(movementDto, user);
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Gets all movements by product ID
   * @param productId - The ID of the product
   * @returns All movements by product ID
   */
  async getMovementsByProductId(
    productId: string,
    filterMovementDto: FilterMovementDto,
    pagination: PaginationDto,
  ): Promise<InventoryMovement[]> {
    try {
      await this.findProductById(productId);

      // Construir el query dinámico
      const query: FilterQuery<InventoryMovement> = { productId };

      // Campos string
      Object.entries(filterMovementDto).forEach(([key, value]) => {
        if (typeof value === 'string') {
          // ¿fecha o texto?
          if (key.toLowerCase().includes('date')) {
            query[key] = { $gte: new Date(value) };
          } else {
            query[key] = { $regex: value, $options: 'i' };
          }
        } else if (typeof value === 'number') {
          query[key] = value;
        }
      });

      // Ejecutar la búsqueda sobre movements
      const movements = await this.movementModel
        .find(query)
        .sort({ movementDate: -1 })
        .skip(pagination.skip || 0)
        .limit(pagination.limit || 10)
        .exec();

      return movements;
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Gets all low stock items
   * @returns All low stock items
   */
  async getLowStockItems(): Promise<Inventory[]> {
    try {
      return this.inventoryModel
        .find({
          isLowStock: true,
          isActive: true,
        })
        .populate('productId')
        .exec();
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Gets all expiring items
   * @param days - The number of days to check for expiration
   * @returns All expiring items
   */
  async getExpiringItems(days: number = 30): Promise<Inventory[]> {
    try {
      const dateThreshold = new Date();

      dateThreshold.setDate(dateThreshold.getDate() + days);

      return this.inventoryModel
        .find({
          batchExpiration: { $lte: dateThreshold },
          isActive: true,
        })
        .populate('productId')
        .exec();
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Finds a product by ID
   * @param productId - The ID of the product
   * @returns The product
   * @throws NotFoundException if the product is not found
   */
  private async findProductById(productId: string): Promise<ProductDocument> {
    try {
      const product = await this.productModel.findById(productId).exec();

      if (!product) {
        throw new NotFoundException(`Product with ID ${productId} not found`);
      }

      return product;
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Validates if the product and inventory already exists
   * @param productId - The ID of the product
   * @throws NotFoundException if the product is not found
   * @throws HttpException if the inventory already exists
   */
  private async validExistingProductAndInventory(productId: string): Promise<ProductDocument> {
    try {
      const product = await this.productModel.findById(productId).exec();

      if (!product) {
        throw new NotFoundException(`Product with ID ${productId} not found`);
      }

      const inventory = await this.inventoryModel.findOne({ productId }).exec();

      if (inventory) {
        throw new HttpException(
          `Inventory already exists for product ${productId}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      return product;
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }
}

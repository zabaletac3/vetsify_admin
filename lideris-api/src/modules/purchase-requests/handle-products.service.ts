import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InventoryMovementDto } from '@shared/dtos/inventory/inventory-movement.dto';
import { Model, UpdateQuery } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { PurchaseRequest, PurchaseRequestDocument } from '@shared/schemas/purchase-request.schema';
import { Product, ProductDocument, ProductWithInventory } from '@shared/schemas/product.schema';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';

import { InventoryMovementService } from '../inventory/inventory-movement.service';
import { MovementType } from '../inventory/inventory.enum';

export class HandleProductsDto extends InventoryMovementDto {}

@Injectable()
export class HandleProductsService {
  constructor(
    @InjectModel(PurchaseRequest.name)
    private readonly purchaseRequestModel: Model<PurchaseRequestDocument>,
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
    private readonly inventoryMovementService: InventoryMovementService,
  ) {}

  /**
   * Processes an inventory movement
   * @param movementDto - The DTO containing the inventory movement data
   * @returns The updated inventory item
   * @throws NotFoundException if the inventory item is not found
   */
  async processMovement(purchaseRequestId: string, movementDto: HandleProductsDto, user: string) {
    try {
      if (!purchaseRequestId) {
        throw new HttpException('PURCHASE_REQUEST_ID_REQUIRED', HttpStatus.BAD_REQUEST);
      }

      const { product, purchaseRequest } = await this.validateEntities(
        purchaseRequestId,
        movementDto.productId,
      );

      if (movementDto.type === MovementType.Out) {
        const item = this.validateIfProductExistOnPurchaseRequest(purchaseRequest, product);

        this.validateIfProductHasEnoughStock(product, movementDto.quantity);

        if (movementDto.quantity > item.quantity) {
          throw new HttpException(
            `QUANTITY_EXCEEDS_REQUESTED: REQUESTED_TO_ATTEND: ${movementDto.quantity}, PENDING: ${item.quantity}`,
            HttpStatus.BAD_REQUEST,
          );
        }

        const query = {
          _id: purchaseRequestId,
          'items.idProduct': movementDto.productId,
        };

        const update: UpdateQuery<PurchaseRequestDocument> = {
          $inc: {
            'items.$.quantityAttended': movementDto.quantity,
            'items.$.quantity': -movementDto.quantity,
          },
        };

        await this.purchaseRequestModel.updateOne(query, update, { new: true });

        await this.updatePurchaseRequestStatus(purchaseRequestId);
      }

      return this.inventoryMovementService.processMovement(movementDto, user);
    } catch (error) {
      console.log(error);
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  private async validateEntities(purchaseRequestId: string, productId: string) {
    const [product, purchaseRequest] = await Promise.all([
      this.productModel
        .findById(productId, { _id: 1, inventory: 1 })
        .populate({
          path: 'inventory',
          options: { lean: true },
        })
        .lean<ProductWithInventory>()
        .exec(),
      this.purchaseRequestModel
        .findById(purchaseRequestId, {
          _id: 1,
          items: 1,
        })
        .lean(),
    ]);

    if (!product) throw new HttpException('PRODUCT_NOT_FOUND', HttpStatus.NOT_FOUND);

    if (!purchaseRequest)
      throw new HttpException('PURCHASE_REQUEST_NOT_FOUND', HttpStatus.NOT_FOUND);

    if (purchaseRequest.status === PurchaseRequestStatus.approved)
      throw new HttpException('PURCHASE_REQUEST_ALREADY_APPROVED', HttpStatus.BAD_REQUEST);

    return { product, purchaseRequest };
  }

  async updatePurchaseRequestStatus(purchaseRequestId: string) {
    const updatedPurchaseRequest = await this.purchaseRequestModel.findById(purchaseRequestId, {
      items: 1,
      status: 1,
    });

    const pendingItems = updatedPurchaseRequest.items.filter((item) => item.quantity > 0);

    let newStatus: PurchaseRequestStatus;

    if (pendingItems.length === 0) {
      newStatus = PurchaseRequestStatus.stocked;
    } else {
      newStatus = PurchaseRequestStatus.partiallyStocked;
    }

    if (updatedPurchaseRequest.status !== newStatus) {
      await this.purchaseRequestModel.updateOne(
        { _id: purchaseRequestId },
        { $set: { status: newStatus } },
      );
    }

    return updatedPurchaseRequest;
  }

  private validateIfProductExistOnPurchaseRequest(
    purchaseRequest: PurchaseRequestDocument,
    product: ProductDocument,
  ) {
    const item = purchaseRequest.items.find(
      (item) => item.type === 'product' && item.idProduct.toString() === product._id.toString(),
    );

    if (!item) {
      throw new HttpException('PRODUCT_NOT_FOUND_IN_PURCHASE_REQUEST', HttpStatus.NOT_FOUND);
    }

    return item;
  }

  private validateIfProductHasEnoughStock(product: ProductWithInventory, quantity: number) {
    if (product.inventory.stock < quantity) {
      throw new HttpException('PRODUCT_HAS_NOT_ENOUGH_STOCK', HttpStatus.BAD_REQUEST);
    }
  }
}

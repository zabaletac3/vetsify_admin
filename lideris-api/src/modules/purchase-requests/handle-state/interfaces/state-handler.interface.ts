import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { UpdatePurchaseRequestDto } from '@shared/dtos/purchase-request/update-purchase-request.dto';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';

export interface StateTransitionResult {
  success: boolean;
  updatedData: Partial<UpdatePurchaseRequestDto>;
  shouldDispatchJob?: boolean;
  jobType?: string;
}

export interface StateContext {
  purchaseRequest: PurchaseRequest;
  userId: string;
  updateDto: UpdatePurchaseRequestDto;
}

export interface IStateHandler {
  /**
   * Current state name
   */
  readonly stateName: PurchaseRequestStatus;

  /**
   * Get allowed transitions
   */
  getAllowedTransitions(): PurchaseRequestStatus[];

  /**
   * Validate if can transition to new state
   */
  canTransitionTo(newStatus: PurchaseRequestStatus): boolean;

  /**
   * Execute transition logic to new state
   */
  handleTransition(context: StateContext): Promise<StateTransitionResult>;

  /**
   * Validate specific rules before allowing transition
   */
  validateTransition(context: StateContext): Promise<void>;
}

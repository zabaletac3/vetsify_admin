import { NotificationCategory } from '@shared/enum/notification.enum';

export interface INotificationTouchPayload {
  _id: string;
  userDestination: string;
  category: NotificationCategory;
  serial: string;
}

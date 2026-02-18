import { SetMetadata } from '@nestjs/common';

/**
 * Decorador @Authorized - Valida si el usuario tiene permiso de "authorized"
 *
 * Uso simple:
 * @Authorized()
 * async someMethod() { ... }
 *
 * El decorador verifica que el usuario (obtenido en el middleware) tenga
 * el permiso "authorized" en su posición actual.
 */
export const AUTHORIZED_KEY = 'authorized';
export const Authorized = () => SetMetadata(AUTHORIZED_KEY, true);

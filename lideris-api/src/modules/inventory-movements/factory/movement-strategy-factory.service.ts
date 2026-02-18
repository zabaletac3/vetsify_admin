import { join } from 'path';
import * as fs from 'fs';
import * as path from 'path';

import { Injectable, OnModuleInit, Type } from '@nestjs/common';
import { MovementType } from 'src/modules/inventory/inventory.enum';
import { ModuleRef } from '@nestjs/core';

import { MovementStrategy } from '../strategies/base.strategy.interface';

@Injectable()
export class MovementStrategyFactoryService implements OnModuleInit {
  private readonly strategies = new Map<string, Type<MovementStrategy>>();

  constructor(private moduleRef: ModuleRef) {}

  async onModuleInit() {
    const strategiesDir = join(__dirname, '../strategies');

    const files = fs.readdirSync(strategiesDir).filter((file) => file.endsWith('strategy.js'));

    for (const file of files) {
      const strategyName = this.getStrategyName(file);

      const modulePath = `../strategies/${file.replace('.js', '')}`;

      // console.log('modulePath', modulePath);

      const module = await import(modulePath);

      const strategyClass = module[strategyName] as Type<MovementStrategy>;

      // console.log('strategyClass', strategyClass);

      // if (this.isStrategyClass(strategyClass)) {
      if (strategyClass) {
        // const instance = await this.moduleRef.get(strategyClass, { strict: true });

        // console.log('instance', instance);

        const key = strategyName.replace('MovementStrategy', '').toLowerCase() as MovementType;

        // console.log('key', key);

        this.strategies.set(key, strategyClass);

        // console.log('this.strategies', this.strategies);
      }

      this.getStrategy(MovementType.In);
    }
  }

  async getStrategy(type: MovementType): Promise<MovementStrategy> {
    console.log('LLEGO AQUI');

    console.log('type', type);

    const strategy = this.strategies.get(type);

    console.log('strategy', strategy);

    if (!strategy) {
      throw new Error(`Strategy for type ${type} not found`);
    }

    return strategy;
  }

  private getStrategyName(file: string): string {
    return (
      file
        .replace('.strategy.js', '')
        .split('-')
        .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
        .join('') + 'Strategy'
    );
  }

  private isStrategyClass(value: any): value is new (...args: any[]) => MovementStrategy {
    return value && typeof value === 'function' && value.prototype?.apply;
  }
}

# API de Monedas Mejorada - Sistema Multi-Moneda

## Descripción

Sistema completo de conversión de monedas que soporta múltiples divisas internacionales, incluyendo TRM oficial de Colombia y tasas de cambio globales en tiempo real.

## Monedas Soportadas

- **USD** - Dólar Estadounidense
- **EUR** - Euro
- **CNY** - Yuan Chino
- **COP** - Peso Colombiano (con TRM oficial)
- **GBP** - Libra Esterlina
- **JPY** - Yen Japonés
- **CAD** - Dólar Canadiense
- **AUD** - Dólar Australiano
- **BRL** - Real Brasileño
- **MXN** - Peso Mexicano

## Endpoints Disponibles

### 1. TRM del Banco de la República (Colombia)

#### Obtener TRM del día actual
```
GET /api/v1/currency/trm
```

#### Obtener TRM por fecha específica
```
GET /api/v1/currency/trm/by-date?date=2024-01-15
```

### 2. Conversión de Monedas

#### Convertir entre monedas
```
POST /api/v1/currency/convert
```

**Body:**
```json
{
  "amount": 100,
  "fromCurrency": "USD",
  "toCurrency": "EUR",
  "date": "2024-01-15"
}
```

**Respuesta:**
```json
{
  "originalAmount": 100,
  "convertedAmount": 85.50,
  "exchangeRate": 0.855,
  "fromCurrency": "USD",
  "toCurrency": "EUR",
  "date": "2024-01-15",
  "source": "Exchange Rate API",
  "consultedAt": "2024-01-15T10:30:00.000Z"
}
```

### 3. Tasas de Cambio Múltiples

#### Obtener todas las tasas desde una moneda base
```
GET /api/v1/currency/rates?baseCurrency=USD&date=2024-01-15
```

**Respuesta:**
```json
{
  "date": "2024-01-15",
  "rates": {
    "EUR": 0.855,
    "CNY": 7.2,
    "COP": 4200,
    "GBP": 0.78,
    "JPY": 150.0,
    "CAD": 1.35,
    "AUD": 1.52,
    "BRL": 5.1,
    "MXN": 18.5
  },
  "baseCurrency": "USD",
  "source": "Exchange Rate API",
  "consultedAt": "2024-01-15T10:30:00.000Z"
}
```

### 4. Monedas Soportadas

#### Listar monedas disponibles
```
GET /api/v1/currency/supported-currencies
```

**Respuesta:**
```json
{
  "currencies": ["USD", "EUR", "CNY", "COP", "GBP", "JPY", "CAD", "AUD", "BRL", "MXN"],
  "count": 10
}
```

### 5. Conversión Rápida USD a COP (Legacy)

#### Convertir USD a COP usando TRM
```
GET /api/v1/currency/convert/usd-to-cop?amount=100&date=2024-01-15
```

## Características Avanzadas

### 🔄 **Conversión Bidireccional**
- Soporte para conversión entre cualquier par de monedas
- Conversión automática USD ↔ COP usando TRM oficial
- Conversión internacional usando APIs externas

### 📊 **Múltiples Fuentes de Datos**
- **Banco de la República**: TRM oficial para COP
- **Exchange Rate API**: Tasas internacionales en tiempo real
- **Fallback Rates**: Tasas de respaldo para alta disponibilidad

### 🛡️ **Robustez y Confiabilidad**
- Sistema de fallback automático
- Timeouts configurables
- Logging detallado para debugging
- Validación de datos de entrada

### ⚡ **Rendimiento Optimizado**
- Cache de tasas de cambio (próxima implementación)
- Timeouts cortos para APIs externas
- Respuestas rápidas con datos de fallback

## Ejemplos de Uso en Frontend

### React Hook para Conversión

```typescript
import { useState, useEffect } from 'react';

export const useCurrencyConverter = () => {
  const [rates, setRates] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRates = async () => {
      try {
        const response = await fetch('/api/v1/currency/rates?baseCurrency=USD');
        const data = await response.json();
        setRates(data.rates);
      } catch (error) {
        console.error('Error fetching rates:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchRates();
  }, []);

  const convert = (amount: number, from: string, to: string): number => {
    if (from === to) return amount;
    if (from === 'USD') return amount * (rates[to] || 1);
    if (to === 'USD') return amount / (rates[from] || 1);
    return amount * (rates[to] || 1) / (rates[from] || 1);
  };

  return { rates, loading, convert };
};
```

### Servicio de Conversión

```typescript
export class CurrencyService {
  async convertCurrency(
    amount: number,
    fromCurrency: string,
    toCurrency: string,
    date?: string
  ) {
    const response = await fetch('/api/v1/currency/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount,
        fromCurrency,
        toCurrency,
        date,
      }),
    });

    return response.json();
  }

  async getRates(baseCurrency = 'USD') {
    const response = await fetch(`/api/v1/currency/rates?baseCurrency=${baseCurrency}`);
    return response.json();
  }
}
```

## Casos de Uso en Órdenes de Compra

### 1. **Mostrar Precios en Múltiples Monedas**
```typescript
// Mostrar precio de un producto en USD y COP
const productPrice = 100; // USD
const usdToCop = await convertCurrency(productPrice, 'USD', 'COP');
console.log(`Precio: $${productPrice} USD ($${usdToCop} COP)`);
```

### 2. **Comparar Proveedores Internacionales**
```typescript
// Comparar precios de proveedores en diferentes monedas
const supplierA = { price: 100, currency: 'USD' };
const supplierB = { price: 85, currency: 'EUR' };

const supplierAInCOP = await convertCurrency(supplierA.price, 'USD', 'COP');
const supplierBInCOP = await convertCurrency(supplierB.price, 'EUR', 'COP');

console.log(`Proveedor A: $${supplierAInCOP} COP`);
console.log(`Proveedor B: $${supplierBInCOP} COP`);
```

### 3. **Reportes Financieros Multi-Moneda**
```typescript
// Generar reporte con totales en diferentes monedas
const orders = [
  { amount: 1000, currency: 'USD' },
  { amount: 500, currency: 'EUR' },
  { amount: 2000, currency: 'COP' },
];

const totals = await Promise.all(
  orders.map(async (order) => ({
    ...order,
    amountInCOP: await convertCurrency(order.amount, order.currency, 'COP'),
  }))
);
```

## Configuración y Mantenimiento

### Variables de Entorno
```env
# APIs de cambio de divisas
EXCHANGE_RATE_API_URL=https://api.exchangerate-api.com/v4/latest
FIXER_API_URL=https://api.fixer.io/latest

# Timeouts
CURRENCY_API_TIMEOUT=5000
TRM_API_TIMEOUT=10000
```

### Actualización de Tasas de Fallback
Las tasas de fallback se actualizan manualmente en el código. Para actualizarlas:

1. Acceder a `src/modules/currency/currency.service.ts`
2. Actualizar el objeto `FALLBACK_RATES`
3. Desplegar la nueva versión

### Monitoreo
- Logs detallados en cada conversión
- Métricas de uso de APIs externas
- Alertas por fallos en APIs externas
- Endpoint de debug para troubleshooting

## Migración desde Sistema Anterior

El sistema anterior sigue funcionando:
- `GET /api/v1/currency/trm` - Funciona igual
- `GET /api/v1/currency/convert/usd-to-cop` - Funciona igual

Nuevos endpoints disponibles:
- `POST /api/v1/currency/convert` - Conversión general
- `GET /api/v1/currency/rates` - Tasas múltiples
- `GET /api/v1/currency/supported-currencies` - Lista de monedas

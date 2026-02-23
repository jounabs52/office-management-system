// // =============================================================================
// // PRISMA CLIENT CONFIGURATION
// // =============================================================================
// // Singleton pattern for Prisma client to prevent multiple instances
// // in development mode (due to hot reloading)
// // =============================================================================

// import { PrismaClient } from '@prisma/client';

// // Declare global prisma variable for hot reloading
// const globalForPrisma = globalThis;

// // Create or reuse Prisma client instance
// export const prisma = globalForPrisma.prisma ?? new PrismaClient({
//   log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
// });

// // Store client in global for hot reload preservation
// if (process.env.NODE_ENV !== 'production') {
//   globalForPrisma.prisma = prisma;
// }

// export default prisma;
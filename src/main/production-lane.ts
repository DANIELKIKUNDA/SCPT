import PQueue from 'p-queue'
// Shared across projects so final encoding cannot overlap another composition.
export const productionLane=new PQueue({concurrency:1})

import {totalmem} from 'node:os'
import PQueue from 'p-queue'

export const productionLane=new PQueue({concurrency:1})
export function economy(bytes=totalmem(),forced=process.env.SCPT_ECO_8GB){
 const compact=bytes<=9*1024**3||forced==='1'
 return {
  compact,
  seconds:compact?10:20,
  cacheMiB:compact?48:128,
  reserveMiB:compact?960:640,
  pauseMs:compact?1500:0
 }
}
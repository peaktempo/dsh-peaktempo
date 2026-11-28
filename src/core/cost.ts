import { lookupModel, type Policy, type Rates } from './policy.js';
export const MAX_TOKENS = 1_000_000_000_000;
export interface Workload { input: number; output: number; cacheBp: number }
export function validWorkload(w: Workload): boolean {
  return [w.input,w.output].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=MAX_TOKENS) && Number.isInteger(w.cacheBp)&&w.cacheBp>=0&&w.cacheBp<=10000;
}
function scaled(rate:string): bigint { const [whole,frac='']=rate.split('.'); return BigInt(whole!)*1000000n+BigInt(frac.padEnd(6,'0')); }
const denominator=10n**16n;
function decimal(n:bigint): string {
  const sign=n<0n?'-':''; const a=n<0n?-n:n;
  const fraction=(a%denominator).toString().padStart(16,'0').replace(/0+$/,'');
  return sign+(a/denominator).toString()+(fraction?'.'+fraction:'');
}
/** Exact decimal USD; expected hit/miss counts may be fractional. No billing inference. */
export function estimate(policy:Policy, modelId:string, w:Workload) {
  if (!validWorkload(w)) throw new RangeError('Invalid workload');
  const model=lookupModel(policy,modelId);
  const input=BigInt(w.input), output=BigInt(w.output), bp=BigInt(w.cacheBp);
  const price=(r:Rates)=>input*bp*scaled(r.cacheHit)+input*(10000n-bp)*scaled(r.cacheMiss)+output*10000n*scaled(r.output);
  const peak=price(model.peak), offPeak=price(model.offPeak);
  return {peak:decimal(peak),offPeak:decimal(offPeak),difference:decimal(peak-offPeak)};
}

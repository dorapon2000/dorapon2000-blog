import fc from 'fast-check';

// FC_SEED で生成する入力を固定し、FC_NUM_RUNS で 1 つの性質を試す回数を変える
fc.configureGlobal({
  ...(process.env.FC_SEED && { seed: Number(process.env.FC_SEED) }),
  ...(process.env.FC_NUM_RUNS && { numRuns: Number(process.env.FC_NUM_RUNS) }),
});

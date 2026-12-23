import { Queue, Worker } from "bullmq";
import { env } from "../config/env";
import { logger } from "../config/logger";
import { batchService } from "../modules/batches/batches.service";

const QUEUE_NAME = "batch-expiration";
const SCHEDULER_ID = "daily-batch-expiration";
const JOB_NAME = "expire-overdue-batches";

const connection = {
  url: env.REDIS_URL,
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
};

let queue: Queue | null = null;
let worker: Worker | null = null;

export async function startBatchExpirationJob(): Promise<void> {
  if (!queue) {
    queue = new Queue(QUEUE_NAME, {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 5_000 },
        removeOnComplete: { count: 30 },
        removeOnFail: { count: 100 },
      },
    });
  }

  if (!worker) {
    worker = new Worker(
      QUEUE_NAME,
      async (job) => {
        logger.info({ jobId: job.id, name: job.name }, "Running daily batch expiration check");
        const { expiredCount } = await batchService.expireOverdueBatches();
        logger.info({ jobId: job.id, expiredCount }, "Daily batch expiration check completed");
        return { expiredCount };
      },
      { connection }
    );

    worker.on("completed", (job) => {
      logger.info({ jobId: job.id, name: job.name }, "Batch expiration job completed");
    });

    worker.on("failed", (job, err) => {
      logger.error({ jobId: job?.id, name: job?.name, err }, "Batch expiration job failed");
    });
  }

  await queue.upsertJobScheduler(
    SCHEDULER_ID,
    { pattern: "0 3 * * *", tz: "America/Sao_Paulo" },
    { name: JOB_NAME }
  );

  logger.info(
    { schedulerId: SCHEDULER_ID, pattern: "0 3 * * *", tz: "America/Sao_Paulo" },
    "Batch expiration scheduler registered"
  );
}

export async function stopBatchExpirationJob(): Promise<void> {
  if (worker) {
    await worker.close();
    worker = null;
  }
  if (queue) {
    await queue.close();
    queue = null;
  }
}

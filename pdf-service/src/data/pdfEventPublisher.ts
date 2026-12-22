import { connect, type Channel, type ChannelModel } from "amqplib";
import { getRabbitMqUrl } from "../config";

const QUEUE = "pdf-events";

export type PdfEvent = {
  event: "pdf.generated" | "pdf.failed";
  jobId: string;
};

// Null = not connected to RabbitMQ right now
let channel: Channel | null = null;

// Runs after every connection: a channel dies with its connection
async function setupChannel(connection: ChannelModel): Promise<void> {
  channel = await connection.createChannel();
  await channel.assertQueue(QUEUE, { durable: true });
}

export async function connectPublisher(): Promise<void> {
  const connection = await connect(getRabbitMqUrl(), {
    recovery: { maxDelay: 5000, waitForConnect: false, setup: setupChannel },
  });

  connection.on("connect", () => {
    console.log("Connected to RabbitMQ");
  });

  connection.on("connect-failed", (error) => {
    console.error("RabbitMQ is not reachable", error.message);
  });

  connection.on("error", (error) => {
    console.error("RabbitMQ connection error:", error.message);
  });

  connection.on("disconnect", () => {
    channel = null;
  });
}

export function publishPdfEvent(event: PdfEvent): void {
  if (channel === null) {
    console.error(`Event ${event.jobId} lost`);
    return;
  }

  try {
    const content = Buffer.from(JSON.stringify(event));

    channel?.sendToQueue(QUEUE, content, { persistent: true });
  } catch (error) {
    console.error("Event lost", error);
  }
}

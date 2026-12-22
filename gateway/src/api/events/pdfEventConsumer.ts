import { connect, type ChannelModel } from "amqplib";
import { handlePdfEvent } from "../../business/pdfStatService";
import { getRabbitMqUrl } from "../../config";

const QUEUE = "pdf-events";

// Runs after every connection: new channel, same queue, start reading again
async function setupConsumer(connection: ChannelModel): Promise<void> {
  const channel = await connection.createChannel();

  await channel.assertQueue(QUEUE, { durable: true });

  await channel.consume(QUEUE, async (message) => {
    if (message === null) {
      return;
    }

    try {
      await handlePdfEvent(message.content.toString());
      channel.ack(message);
    } catch (error) {
      console.error("Error", error);

      try {
        channel.nack(message, false, false);
      } catch (nackError) {
        console.error("Could not answer RabbitMQ:", nackError);
      }
    }
  });
}

export async function startPdfEventConsumer(): Promise<void> {
  const connection = await connect(getRabbitMqUrl(), {
    recovery: { maxDelay: 5000, waitForConnect: false, setup: setupConsumer },
  });

  connection.on("connect", () => {
    console.log("Connected to RabbitMQ");
  });
  connection.on("connect-failed", (error) => {
    console.error("RabbitMQ is not reachable:", error.message);
  });
  // Without an "error" listener, a lost connection stops Node
  connection.on("error", (error) => {
    console.error("RabbitMQ connection error:", error.message);
  });
}

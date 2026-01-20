import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUI from "@fastify/swagger-ui";
import closeWithGrace from "close-with-grace";
import Fastify from "fastify";
import {
  type FastifyZodOpenApiSchema,
  type FastifyZodOpenApiTypeProvider,
  fastifyZodOpenApiPlugin,
  fastifyZodOpenApiTransformers,
  serializerCompiler,
  validatorCompiler,
} from "fastify-zod-openapi";
import z from "zod";

const app = Fastify({
  logger: true,
});

app.setValidatorCompiler(validatorCompiler);
app.setSerializerCompiler(serializerCompiler);

await app.register(fastifyZodOpenApiPlugin);
await app.register(fastifySwagger, {
  openapi: {
    info: {
      title: "hello world",
      version: "1.0.0",
    },
    openapi: "3.1.0",
  },
  ...fastifyZodOpenApiTransformers,
});
await app.register(fastifySwaggerUI, {
  routePrefix: "/swagger",
});

app.withTypeProvider<FastifyZodOpenApiTypeProvider>().route({
  method: "POST",
  url: "/",
  schema: {
    body: z.object({
      jobId: z.string().meta({
        description: "Job ID",
        example: "60002023",
      }),
    }),
    response: {
      201: z.object({
        jobId: z.string().meta({
          description: "Job ID",
          example: "60002023",
        }),
      }),
    },
  } satisfies FastifyZodOpenApiSchema,
  handler: async (_req, res) =>
    res.send({
      jobId: "60002023",
    }),
});
await app.ready();

closeWithGrace({ delay: 500 }, async function ({ signal, err, manual }) {
  if (err) {
    app.log.error(err);
  }
  await app.close();
});

app.listen({ port: 3000 }, (err) => {
  if (err) {
    app.log.error(err);
    process.exit(1);
  }
});

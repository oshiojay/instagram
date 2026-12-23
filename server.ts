import dotenv from "dotenv";
dotenv.config();
import express from 'express';
import prisma from './config/prisma';
 import swaggerUi from "swagger-ui-express"
 import swagger from "./swagger"
 import cors from "cors"

import userRoutes from './routes/user';

const app = express();
app.use(express.json());

const allowedOrigins = [
  process.env.FRONTEND_URL,
  "http://localhost:3000",
  "https://instagram-mruw.onrender.com",
].filter(Boolean) as string[];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use('/apisDocs', swaggerUi.serve, swaggerUi.setup(swagger))

app.use('/api/v1/users', userRoutes);

 const PORT = process.env.PORT || 1111

 const databaseConnection = async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    console.log("database connected successfully");

    app.listen(PORT, () => {
      console.log(`Server is listening on port: ${PORT}`);
    });
  } catch (error) {
    console.error("unable to connect to database:", error);
    process.exit(1);
  }
};

databaseConnection();
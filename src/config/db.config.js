import mysql from "mysql2/promise";
import env from "../config/env.config.js";

const db = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});
db.on("connection", (connection) => {
  console.log("Database connection established");
});
db.on("error", (err) => {
  console.error("Database connection error:", err);
});
export default db;

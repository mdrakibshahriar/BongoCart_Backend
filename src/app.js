const cors = require("cors");
const express = require("express");
const routes = require("./app/routes");
const globalErrorHandler = require("./app/middlewares/globalErrorHandler");
const { limiter } = require("./app/middlewares/rateLimiter");
const app = express();
app.use(cors());

app.use(limiter);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1", routes);
//app.use(routes);

app.use(globalErrorHandler);

module.exports = app;

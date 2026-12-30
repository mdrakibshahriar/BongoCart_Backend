const { ObjectId } = require("mongodb");
const SSLCommerzPayment = require("sslcommerz-lts");
const Order = require("./orderModel");
const Product = require("../products/productModel");
const productService = require("../products/productService");
const ApiError = require("../../error/handleApiError");
const is_live = false;

const addOrder = async (req, res, next) => {
  try {
    const order = req.body;
    const email = order.user.email;
    const products = order.cartProducts;
    const total_price = products.reduce((acc, product) => {
      const sub_total = product.quantity * product.price;
      return acc + sub_total;
    }, 0);
    const transactionId = new ObjectId().toString();
    const data = {
      total_amount: total_price,
      currency: "BDT",
      tran_id: transactionId, // use unique tran_id for each api call
      success_url: `http://10.0.2.2:3000/api/v1/order/payment-success/${transactionId}`,
      fail_url: "http://10.0.2.2:3000/api/v1/order/payment-fail",
      cancel_url: "http://10.0.2.2:3000/api/v1/order/payment-cancel",
      ipn_url: "http://10.0.2.2:3030/ipn",
      shipping_method: "Courier",
      product_name: "Computer.",
      product_category: "Electronic",
      product_profile: "general",
      cus_name: order.user.firstName,
      cus_email: email,
      cus_add1: order.user.address,
      cus_city: order.user.city,
      cus_state: "Dhaka",
      cus_postcode: "1000",
      cus_country: "Bangladesh",
      cus_phone: order.user.phone,
      cus_fax: "01711111111",
      ship_name: "Customer Name",
      ship_add1: "Dhaka",
      ship_add2: "Dhaka",
      ship_city: "Dhaka",
      ship_state: "Dhaka",
      ship_postcode: 1000,
      ship_country: "Bangladesh",
    };

    const sslcz = new SSLCommerzPayment(
      process.env.STORE_ID,
      process.env.STORE_PASSWORD,
      is_live,
    );

    const apiResponse = await sslcz.init(data);
    const GatewayPageURL = apiResponse.GatewayPageURL;

    if (!GatewayPageURL) {
      throw new ApiError(400, "Failed to generate payment");
    }
    for (const product of products) {
      console.log(product.productName);
      await productService.updateSales(product._id, product.quantity);
      await productService.updateAvailableQuantity(
        product._id,
        product.quantity,
      );
    }
    const finalOrder = {
      products,
      totalAmount: total_price,
      paidStatus: false,
      transactionId: transactionId,
      email: email,
      deliveryStatus: "Processing",
    };
    await Order.create(finalOrder);
    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Order initiated successfully",
      payment: true,
      url: GatewayPageURL,
    });
  } catch (error) {
    next(error);
  }
};

const successPayment = async (req, res, next) => {
  try {
    const { transactionId } = req.params;
    const order = await Order.findOne({ transactionId });
    if (!order) {
      throw new ApiError(404, "Order not found");
    }

    const valId = req.body?.val_id || req.query?.val_id;
    if (!valId) {
      throw new ApiError(400, "Missing payment validation ID");
    }

    const validationUrl = is_live
      ? "https://securepay.sslcommerz.com/validator/api/validationserverAPI.php"
      : "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php";
    const params = new URLSearchParams({
      val_id: valId,
      store_id: process.env.STORE_ID,
      store_passwd: process.env.STORE_PASSWORD,
      v: "1",
      format: "json",
    });
    const validationResponse = await fetch(`${validationUrl}?${params}`);
    if (!validationResponse.ok) {
      throw new ApiError(502, "Payment provider validation failed");
    }

    const validation = await validationResponse.json();
    const totalAmount = order.products.reduce(
      (acc, p) => acc + p.price * p.quantity,
      0,
    );
    const validStatuses = new Set(["VALID", "VALIDATED"]);
    if (
      validation.tran_id !== transactionId ||
      !validStatuses.has(validation.status) ||
      validation.currency !== "BDT" ||
      Number(validation.amount) !== Number(totalAmount)
    ) {
      throw new ApiError(400, "Payment validation failed");
    }

    await Order.updateOne(
      { _id: order._id, paidStatus: false },
      { $set: { paidStatus: true } },
    );
    const htmlResponse = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Payment Successful - BongoCart</title>
          <style>
              body {
                  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                  background-color: #f4f7f6;
                  margin: 0;
                  padding: 0;
                  display: flex;
                  justify-content: center;
                  align-items: center;
                  height: 100vh;
              }
              .card {
                  background: #ffffff;
                  padding: 40px;
                  border-radius: 12px;
                  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
                  text-align: center;
                  max-width: 400px;
                  width: 100%;
              }
              .success-icon {
                  font-size: 50px;
                  color: #4BB543;
                  margin-bottom: 20px;
              }
              h1 {
                  color: #333333;
                  font-size: 24px;
                  margin-bottom: 10px;
              }
              .shop-name {
                  color: #6366F1;
                  font-weight: bold;
              }
              p {
                  color: #666666;
                  font-size: 14px;
                  margin: 8px 0;
              }
              .details-box {
                  background: #f9fafb;
                  border: 1px solid #e5e7eb;
                  border-radius: 8px;
                  padding: 15px;
                  margin: 20px 0;
                  text-align: left;
              }
              .details-box div {
                  display: flex;
                  justify-content: space-between;
                  margin-bottom: 8px;
                  font-size: 13px;
              }
              .details-box div:last-child {
                  margin-bottom: 0;
              }
              .label {
                  color: #6b7280;
              }
              .value {
                  color: #111827;
                  font-weight: 600;
              }
              .btn {
                  display: inline-block;
                  background-color: #6366F1;
                  color: #ffffff;
                  padding: 12px 25px;
                  border-radius: 6px;
                  text-decoration: none;
                  font-weight: 600;
                  font-size: 14px;
                  margin-top: 10px;
              }
              .btn:hover {
                  background-color: #4f46e5;
              }
          </style>
      </head>
      <body>
          <div class="card">
              <div class="success-icon">✔️</div>
              <h1>Payment Successful!</h1>
              <p>Thank you for shopping with <span class="shop-name">BongoCart</span>.</p>
              
              <div class="details-box">
                  <div>
                      <span class="label">Transaction ID:</span>
                      <span class="value">${transactionId}</span>
                  </div>
                  <div>
                      <span class="label">Status:</span>
                      <span class="value" style="color: #4BB543;">Paid</span>
                  </div>
                  <div>
                      <span class="label">Total Amount:</span>
                      <span class="value">BDT ${totalAmount}</span>
                  </div>
              </div>

              <p style="font-size: 12px; color: #9ca3af;">You can now close this window and return to the app.</p>
          </div>
      </body>
      </html>
    `;
    res.send(htmlResponse);
  } catch (error) {
    next(error);
  }
};
const failedPayment = async (req, res, next) => {
  try {
    const htmlResponse = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Payment Failed - BongoCart</title>
          <style>
              body {
                  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                  background-color: #f4f7f6;
                  margin: 0;
                  display: flex;
                  justify-content: center;
                  align-items: center;
                  height: 100vh;
              }
              .card {
                  background: #ffffff;
                  padding: 30px;
                  border-radius: 12px;
                  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
                  text-align: center;
                  max-width: 350px;
                  width: 100%;
              }
              .fail-icon {
                  font-size: 45px;
                  color: #EF4444;
                  margin-bottom: 15px;
              }
              h1 {
                  color: #111827;
                  font-size: 20px;
                  margin-bottom: 8px;
              }
              .shop-name {
                  color: #6366F1;
                  font-weight: bold;
              }
              p {
                  color: #6B7280;
                  font-size: 13px;
                  margin: 6px 0;
              }
          </style>
      </head>
      <body>
          <div class="card">
              <div class="fail-icon">❌</div>
              <h1>Payment Failed</h1>
              <p>Your transaction with <span class="shop-name">BongoCart</span> could not be completed.</p>
              <p style="font-size: 12px; color: #9CA3AF; margin-top: 15px;">You can close this window and try again from the app.</p>
          </div>
      </body>
      </html>
    `;
    res.status(400).send(htmlResponse);
  } catch (error) {
    next(error);
  }
};

const getOrderList = async (req, res, next) => {
  try {
    const data = await Order.find({ email: req.params.email });
    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Orders found",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const adminGetOrders = async (req, res, next) => {
  try {
    const data = await Order.find();
    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Orders are found",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const getOrderDetails = async (req, res, next) => {
  try {
    const { email, id } = req.query;
    const data = await Order.findOne(
      { email: email } && { _id: new ObjectId(id) },
    );
    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Order found",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const updateDeliveryStatus = async (req, res, next) => {
  try {
    const updateField = {
      deliveryStatus: req.body.deliveryStatus,
    };
    const data = await findOneAndUpdate(
      { email: req.body.email } && { _id: new ObjectId(req.body.id) },
      { $set: updateField },
      { returnDocument: "after" },
    );
    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Order Updated Successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const monthlyOrder = async (req, res, next) => {
  try {
    const monthlyOrder = await Order.aggregate([
      {
        $project: {
          month: { $month: "$createdAt" },
          year: { $year: "$createdAt" },
        },
      },
      {
        $group: {
          _id: { month: "$month", year: "$year" },
          totalOrders: { $sum: 1 },
        },
      },
      {
        $sort: { "_id.year": 1, "_id.month": 1 },
      },
    ]);
    return res.json(monthlyOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const monthlyAddedProduct = async (req, res, next) => {
  try {
    const addedProducts = await Product.aggregate([
      {
        $project: {
          month: { $month: "$createdAt" },
          year: { $year: "$createdAt" },
        },
      },
      {
        $group: {
          _id: { month: "$month", year: "$year" },
          totalProducts: { $sum: 1 },
        },
      },
      {
        $sort: { "_id.month": 1, "_id.year": 1 },
      },
    ]);
    return res.json(addedProducts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  addOrder,
  getOrderList,
  getOrderDetails,
  updateDeliveryStatus,
  monthlyOrder,
  monthlyAddedProduct,
  adminGetOrders,
  successPayment,
  failedPayment,
};

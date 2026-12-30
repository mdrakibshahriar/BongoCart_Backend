const { findByIdAndUpdate } = require("../user/userModel");
const Brand = require("./brandModel");

const addBrand = async (req, res, next) => {
  try {
    const brand = req.body;
    brand.brand = brand.brand.toLowerCase();
    const result = await Brand.create(brand);
    if (!result) {
      return res.status(400).json({
        success: false,
        message: "Brand not added",
      });
    }
    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Brand added successfully",
      data: result,
    });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern && error.keyValue) {
      return res.status(400).json({
        success: false,
        message: "Duplicate Brand! This Brand already exists!",
      });
    }
    next(error);
  }
};
const updateBrand = async (req, res, next) => {
  try {
    const brand = req.body;
    brand.brand = brand.brand.toLowerCase();
    const updateObject = {
      brand: req.body.brand,
      brandImg: req.body.brandImg,
    };
    const result = await Brand.findByIdAndUpdate(
      { _id: req.params.id },
      { $set: updateObject },
      { returnDocument: "after", upsert: true },
    );
    if (!result) {
      return res.status(400).json({
        success: false,
        message: "Brand not Updated",
      });
    }
    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Brand Updated successfully",
      data: result,
    });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern && error.keyValue) {
      return res.status(400).json({
        success: false,
        message: "Duplicate Brand! This Brand already exists!",
      });
    }
    next(error);
  }
};

const getBrand = async (req, res, next) => {
  try {
    const brand = await Brand.find();
    return res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Brand list found",
      data: brand,
    });
  } catch (error) {
    next(error);
  }
};

const deleteBrand = async (req, res, next) => {
  try {
    const id = req.params.id;
    const result = await Brand.findByIdAndDelete(id);
    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Brand not found",
      });
    }
    return res.status(200).json({
      success: true,
      message: "Brand deleted",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addBrand,
  updateBrand,
  getBrand,
  deleteBrand,
};

const authService = require('../services/auth.service');

async function register(req, res, next) {
  try {
    const result = await authService.registerUser(req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.loginUser(req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

async function demoLogin(req, res, next) {
  try {
    const result = await authService.loginDemoUser();
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

async function me(req, res, next) {
  try {
    const profile = await authService.getCurrentProfile(req.user.id);
    res.status(200).json(profile);
  } catch (error) {
    next(error);
  }
}

async function updateMe(req, res, next) {
  try {
    const updated = await authService.updateProfile(req.user.id, req.body);
    res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  demoLogin,
  me,
  updateMe
};


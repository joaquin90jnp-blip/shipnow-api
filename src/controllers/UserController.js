import { HTTP_STATUS } from '../constants/index.js';

function sendError(res, error) {
  const statusCode = error.statusCode ?? HTTP_STATUS.INTERNAL_SERVER_ERROR;
  res.status(statusCode).json({ error: error.message });
}

export class UserController {
  constructor(userService) {
    this.userService = userService;
  }

  async getAll(req, res) {
    try {
      const users = await this.userService.getAll();
      res.status(HTTP_STATUS.OK).json(users);
    } catch (error) {
      sendError(res, error);
    }
  }

  async getById(req, res) {
    try {
      const user = await this.userService.getById(req.params.id);
      res.status(HTTP_STATUS.OK).json(user);
    } catch (error) {
      sendError(res, error);
    }
  }

  async create(req, res) {
    try {
      const user = await this.userService.create(req.body);
      res.status(HTTP_STATUS.CREATED).json(user);
    } catch (error) {
      sendError(res, error);
    }
  }

  async update(req, res) {
    try {
      const user = await this.userService.update(req.params.id, req.body);
      res.status(HTTP_STATUS.OK).json(user);
    } catch (error) {
      sendError(res, error);
    }
  }

  async delete(req, res) {
    try {
      await this.userService.delete(req.params.id);
      res.status(HTTP_STATUS.NO_CONTENT).send();
    } catch (error) {
      sendError(res, error);
    }
  }
}
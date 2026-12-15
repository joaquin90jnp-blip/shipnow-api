export class UserController {
  constructor(userService) {
    this.userService = userService;
  }

  async getAll(req, res) {
    try {
      const users = await this.userService.getAll();
      res.status(200).json(users);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getById(req, res) {
    try {
      const user = await this.userService.getById(req.params.id);
      res.status(200).json(user);
    } catch (error) {
      const status = error.message === 'Usuario no encontrado' ? 404 : 500;
      res.status(status).json({ error: error.message });
    }
  }

  async create(req, res) {
    try {
      const user = await this.userService.create(req.body);
      res.status(201).json(user);
    } catch (error) {
      const status = error.message.includes('required') || error.message.includes('Invalid') || error.message.includes('already') ? 400 : 500;
      res.status(status).json({ error: error.message });
    }
  }

  async update(req, res) {
    try {
      const user = await this.userService.update(req.params.id, req.body);
      res.status(200).json(user);
    } catch (error) {
      const status = error.message === 'Usuario no encontrado' ? 404 :
                     error.message.includes('required') || error.message.includes('Invalid') || error.message.includes('already') ? 400 : 500;
      res.status(status).json({ error: error.message });
    }
  }

  async delete(req, res) {
    try {
      await this.userService.delete(req.params.id);
      res.status(204).send();
    } catch (error) {
      const status = error.message === 'Usuario no encontrado' ? 404 : 500;
      res.status(status).json({ error: error.message });
    }
  }
}
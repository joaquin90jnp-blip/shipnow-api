export class ProductController {
  constructor(productService) {
    this.productService = productService;
  }

  async getAll(req, res) {
    try {
      const includeUnavailable = req.query.includeUnavailable === 'true';
      const products = await this.productService.getAll({ includeUnavailable });
      res.status(200).json(products);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getById(req, res) {
    try {
      const product = await this.productService.getById(req.params.id);
      res.status(200).json(product);
    } catch (error) {
      const status = error.message === 'Producto no encontrado' ? 404 : 500;
      res.status(status).json({ error: error.message });
    }
  }

  async create(req, res) {
    try {
      const product = await this.productService.create(req.body);
      res.status(201).json(product);
    } catch (error) {
      const status = error.message.includes('must be') ? 400 : 500;
      res.status(status).json({ error: error.message });
    }
  }

  async update(req, res) {
    try {
      const product = await this.productService.update(req.params.id, req.body);
      res.status(200).json(product);
    } catch (error) {
      const status = error.message === 'Producto no encontrado' ? 404 :
                     error.message.includes('must be') ? 400 : 500;
      res.status(status).json({ error: error.message });
    }
  }

  async delete(req, res) {
    try {
      await this.productService.delete(req.params.id);
      res.status(204).send();
    } catch (error) {
      const status = error.message === 'Producto no encontrado' ? 404 : 500;
      res.status(status).json({ error: error.message });
    }
  }
}
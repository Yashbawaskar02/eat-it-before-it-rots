import { fetchProductByBarcode } from '../services/barcodeService.js';

export const lookupBarcode = async (req, res, next) => {
  try {
    const { code } = req.params;
    
    if (!code) {
      return res.status(400).json({ error: 'Barcode is required' });
    }

    const product = await fetchProductByBarcode(code);
    
    if (!product) {
      return res.status(404).json({ found: false });
    }

    res.json({ found: true, product });
  } catch (error) {
    next(error);
  }
};

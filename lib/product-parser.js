// Product Data Parser
// Extracts product information from e-commerce pages

class ProductParser {
  async extractProducts() {
    // Try structured data first
    const structured = this.parseStructuredData();
    if (structured && structured.length > 0) {
      return structured;
    }

    // Fallback to DOM parsing
    return this.parseDOM();
  }

  parseStructuredData() {
    const jsonLdScripts = document.querySelectorAll(
      'script[type="application/ld+json"]'
    );

    const products = [];

    for (const script of jsonLdScripts) {
      try {
        const data = JSON.parse(script.textContent);
        const items = Array.isArray(data) ? data : [data];

        for (const item of items) {
          if (item['@type'] === 'Product' || 
              item['@type'] === 'http://schema.org/Product') {
            products.push(this.extractFromSchema(item));
          }
        }
      } catch (e) {
        console.error('[Parser] Failed to parse JSON-LD:', e);
      }
    }

    return products;
  }

  extractFromSchema(schema) {
    return {
      name: schema.name || '',
      description: schema.description || '',
      price: this.extractPrice(schema),
      currency: schema.offers?.priceCurrency || schema.priceCurrency || 'USD',
      brand: schema.brand?.name || schema.brand || '',
      image: this.extractImage(schema),
      url: schema.url || window.location.href,
      sku: schema.sku || ''
    };
  }

  extractPrice(schema) {
    if (schema.offers?.price) {
      return parseFloat(schema.offers.price);
    }
    if (schema.price) {
      return parseFloat(schema.price);
    }
    return null;
  }

  extractImage(schema) {
    if (typeof schema.image === 'string') {
      return schema.image;
    }
    if (Array.isArray(schema.image) && schema.image.length > 0) {
      return schema.image[0];
    }
    return null;
  }

  parseDOM() {
    const hostname = window.location.hostname;

    // Amazon-specific parsing
    if (hostname.includes('amazon.')) {
      return this.parseAmazon();
    }

    // Generic parsing
    return this.parseGeneric();
  }

  parseAmazon() {
    const products = [];

    // Try to find product listings (search results page)
    const productCards = document.querySelectorAll('[data-component-type="s-search-result"]');
    
    if (productCards.length > 0) {
      productCards.forEach(card => {
        const nameEl = card.querySelector('h2 a span');
        const priceEl = card.querySelector('.a-price .a-offscreen');
        const linkEl = card.querySelector('h2 a');

        if (nameEl) {
          products.push({
            name: nameEl.textContent.trim(),
            price: this.parsePrice(priceEl?.textContent),
            url: linkEl ? 'https://amazon.com' + linkEl.getAttribute('href') : window.location.href,
            description: ''
          });
        }
      });
    } else {
      // Single product page - extract more details
      const nameEl = document.querySelector('#productTitle');
      const priceEl = document.querySelector('.a-price .a-offscreen') || 
                     document.querySelector('#priceblock_ourprice') ||
                     document.querySelector('#corePrice_feature_div .a-offscreen');
      
      // Try to get product description/features
      let description = '';
      const featureBullets = document.querySelector('#feature-bullets');
      if (featureBullets) {
        const bullets = featureBullets.querySelectorAll('li span.a-list-item');
        description = Array.from(bullets).map(b => b.textContent.trim()).join('. ').substring(0, 500);
      }
      
      // Try product description
      if (!description) {
        const descEl = document.querySelector('#productDescription p');
        if (descEl) {
          description = descEl.textContent.trim().substring(0, 500);
        }
      }

      // Get brand
      const brandEl = document.querySelector('#bylineInfo') || document.querySelector('.po-brand .a-span9');
      const brand = brandEl ? brandEl.textContent.trim().replace('Visit the ', '').replace(' Store', '') : '';
      
      if (nameEl) {
        products.push({
          name: nameEl.textContent.trim(),
          price: this.parsePrice(priceEl?.textContent),
          url: window.location.href,
          description: description,
          brand: brand
        });
      }
    }

    return products;
  }

  parseGeneric() {
    const products = [];

    // Try common selectors
    const nameSelectors = ['h1.product-title', 'h1', '.product-name', '[itemprop="name"]'];
    const priceSelectors = ['.price', '.product-price', '[itemprop="price"]'];

    const nameEl = this.findFirstElement(nameSelectors);
    const priceEl = this.findFirstElement(priceSelectors);

    if (nameEl) {
      products.push({
        name: nameEl.textContent.trim(),
        price: this.parsePrice(priceEl?.textContent),
        url: window.location.href,
        description: ''
      });
    }

    return products;
  }

  findFirstElement(selectors) {
    for (const selector of selectors) {
      const el = document.querySelector(selector);
      if (el) return el;
    }
    return null;
  }

  parsePrice(priceText) {
    if (!priceText) return null;
    const match = priceText.match(/[\d,]+\.?\d*/);
    if (match) {
      return parseFloat(match[0].replace(/,/g, ''));
    }
    return null;
  }
}

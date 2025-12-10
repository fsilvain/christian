// Honey-Style Popup Component
// Displays product recommendations

class HoneyPopup {
  constructor() {
    this.popup = null;
    this.isVisible = false;
  }

  show(products) {
    if (this.isVisible) {
      this.update(products);
      return;
    }

    this.createPopup(products);
    document.body.appendChild(this.popup);
    this.isVisible = true;

    // Auto-dismiss after 30 seconds
    setTimeout(() => this.dismiss(), 30000);
  }

  createPopup(products) {
    this.popup = document.createElement('div');
    this.popup.id = 'chatshop-popup';
    this.popup.className = 'chatshop-popup';
    this.popup.innerHTML = this.renderProducts(products);

    // Inject styles
    this.injectStyles();

    // Close button
    const closeBtn = this.popup.querySelector('.close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.dismiss());
    }

    // View product buttons
    this.popup.querySelectorAll('.view-btn').forEach((btn, i) => {
      btn.addEventListener('click', () => {
        if (products[i]?.url) {
          window.location.href = products[i].url;
        }
      });
    });
  }

  renderProducts(products) {
    if (!products || products.length === 0) {
      return '<div class="no-products">No products found</div>';
    }

    return `
      <div class="popup-header">
        <span class="icon">🎯</span>
        <span class="title">Best Matches for You</span>
        <button class="close-btn">×</button>
      </div>
      <div class="popup-subtitle">Based on your ChatGPT research</div>
      <div class="products-list">
        ${products.slice(0, 3).map((p, i) => `
          <div class="product-item">
            <div class="rank-badge">⭐ #${i + 1}</div>
            <div class="match-score">${p.match}% Match</div>
            <div class="product-name">${this.escapeHtml(p.name)}</div>
            <div class="product-why">${this.escapeHtml(p.why || '')}</div>
            <button class="view-btn">View Product</button>
          </div>
        `).join('')}
      </div>
      ${products.length > 3 ? `
        <div class="popup-footer">
          <div class="more-info">+${products.length - 3} more matches</div>
        </div>
      ` : ''}
    `;
  }

  injectStyles() {
    if (document.getElementById('chatshop-styles')) return;

    const style = document.createElement('style');
    style.id = 'chatshop-styles';
    style.textContent = `
      .chatshop-popup {
        position: fixed;
        top: 20px;
        right: 20px;
        width: 380px;
        max-height: 600px;
        background: white;
        border-radius: 12px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.15);
        z-index: 99999;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        animation: slideIn 0.3s ease-out;
        overflow-y: auto;
      }

      @keyframes slideIn {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }

      .popup-header {
        display: flex;
        align-items: center;
        padding: 16px;
        border-bottom: 1px solid #eee;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        border-radius: 12px 12px 0 0;
      }

      .popup-header .icon {
        font-size: 20px;
        margin-right: 8px;
      }

      .popup-header .title {
        flex: 1;
        font-weight: 600;
        font-size: 16px;
      }

      .close-btn {
        background: none;
        border: none;
        color: white;
        font-size: 24px;
        cursor: pointer;
        padding: 0;
        width: 24px;
        height: 24px;
        line-height: 24px;
      }

      .popup-subtitle {
        padding: 8px 16px;
        font-size: 12px;
        color: #666;
        background: #f8f9fa;
      }

      .product-item {
        padding: 16px;
        border-bottom: 1px solid #eee;
        transition: background 0.2s;
      }

      .product-item:hover {
        background: #f8f9fa;
      }

      .rank-badge {
        font-size: 14px;
        font-weight: 600;
        color: #667eea;
        margin-bottom: 4px;
      }

      .match-score {
        font-size: 14px;
        font-weight: 600;
        color: #667eea;
        margin: 4px 0;
      }

      .product-name {
        font-size: 16px;
        font-weight: 600;
        margin: 8px 0;
        color: #333;
      }

      .product-why {
        font-size: 13px;
        color: #666;
        margin: 8px 0;
      }

      .view-btn {
        width: 100%;
        padding: 10px;
        background: #667eea;
        color: white;
        border: none;
        border-radius: 6px;
        font-weight: 600;
        cursor: pointer;
        margin-top: 8px;
        transition: background 0.2s;
      }

      .view-btn:hover {
        background: #5568d3;
      }

      .popup-footer {
        padding: 12px 16px;
        text-align: center;
        font-size: 12px;
        color: #666;
        background: #f8f9fa;
        border-radius: 0 0 12px 12px;
      }
    `;
    document.head.appendChild(style);
  }

  update(products) {
    if (this.popup) {
      this.popup.innerHTML = this.renderProducts(products);
    }
  }

  dismiss() {
    if (this.popup) {
      this.popup.style.animation = 'slideOut 0.3s ease-out';
      setTimeout(() => {
        if (this.popup && this.popup.parentNode) {
          this.popup.remove();
        }
        this.isVisible = false;
      }, 300);
    }
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

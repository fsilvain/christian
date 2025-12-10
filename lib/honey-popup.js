// ChatShop Popup Component
// Displays AI analysis of current product + recommendations based on ChatGPT context

class HoneyPopup {
  constructor() {
    this.popup = null;
    this.isVisible = false;
    this.isMinimized = false;
  }

  /**
   * Show the full popup with context, current product analysis, and recommendations
   */
  show(data) {
    if (this.isVisible) {
      this.update(data);
      return;
    }

    this.createPopup(data);
    document.body.appendChild(this.popup);
    this.isVisible = true;
  }

  createPopup(data) {
    this.popup = document.createElement('div');
    this.popup.id = 'chatshop-popup';
    this.popup.className = 'chatshop-popup';
    this.popup.innerHTML = this.renderContent(data);

    this.injectStyles();
    this.attachEventListeners(data);
  }

  renderContent(data) {
    const { context, currentProduct, recommendations, analysis, pageType, brandDetected, suggestedAction, relevanceReason } = data;

    return `
      <div class="cs-header">
        <div class="cs-header-left">
          <span class="cs-logo">🎯</span>
          <span class="cs-title">ChatShop</span>
        </div>
        <div class="cs-header-actions">
          <button class="cs-btn-icon cs-minimize" title="Minimize">−</button>
          <button class="cs-btn-icon cs-close" title="Close">×</button>
        </div>
      </div>

      <div class="cs-body">
        ${this.renderContext(context)}
        ${this.renderPageStatus(pageType, brandDetected, suggestedAction, relevanceReason)}
        ${this.renderCurrentProduct(currentProduct, analysis)}
        ${this.renderRecommendations(recommendations)}
      </div>

      <div class="cs-footer">
        <span class="cs-powered">Powered by your ChatGPT research</span>
      </div>
    `;
  }

  renderPageStatus(pageType, brandDetected, suggestedAction, relevanceReason) {
    if (!pageType || pageType === 'product_detail') {
      return ''; // Don't show for product pages - the product analysis section handles it
    }

    const pageTypeLabels = {
      'brand_homepage': '🏠 Brand Website',
      'product_listing': '📋 Product Listing',
      'category': '📁 Category Page',
      'retailer': '🛒 Retailer'
    };

    const label = pageTypeLabels[pageType] || '🔍 Shopping Page';

    return `
      <div class="cs-section cs-page-status">
        <div class="cs-status-badge">
          <span class="cs-status-icon">${label.split(' ')[0]}</span>
          <span class="cs-status-text">${label.substring(2)}</span>
          ${brandDetected ? `<span class="cs-brand-badge">${this.escapeHtml(brandDetected)}</span>` : ''}
        </div>
        
        ${relevanceReason ? `
          <div class="cs-relevance">
            <span class="cs-icon-small">✓</span> ${this.escapeHtml(relevanceReason)}
          </div>
        ` : ''}

        ${suggestedAction ? `
          <div class="cs-suggested-action">
            <span class="cs-action-icon">👉</span>
            <span>${this.escapeHtml(suggestedAction)}</span>
          </div>
        ` : ''}
      </div>
    `;
  }

  renderContext(context) {
    if (!context || !context.isProductResearch) {
      return `
        <div class="cs-section cs-context">
          <div class="cs-section-header">
            <span class="cs-icon">💬</span>
            <span>Your Shopping Goal</span>
          </div>
          <div class="cs-context-empty">
            <p>No shopping research detected yet.</p>
            <p class="cs-hint">Chat with ChatGPT about what you're looking for!</p>
          </div>
        </div>
      `;
    }

    const intent = context.shoppingIntent || context;
    
    return `
      <div class="cs-section cs-context">
        <div class="cs-section-header">
          <span class="cs-icon">🎯</span>
          <span>What You're Looking For</span>
        </div>
        <div class="cs-context-content">
          ${intent.productType ? `
            <div class="cs-product-type">${this.escapeHtml(intent.productType)}</div>
          ` : ''}
          
          ${intent.summary ? `
            <div class="cs-summary">"${this.escapeHtml(intent.summary)}"</div>
          ` : ''}

          ${intent.requirements?.length ? `
            <div class="cs-tags cs-requirements">
              <span class="cs-tag-label">✓ Must have:</span>
              ${intent.requirements.map(r => `<span class="cs-tag cs-tag-green">${this.escapeHtml(r)}</span>`).join('')}
            </div>
          ` : ''}

          ${intent.exclusions?.length ? `
            <div class="cs-tags cs-exclusions">
              <span class="cs-tag-label">✗ Avoid:</span>
              ${intent.exclusions.map(e => `<span class="cs-tag cs-tag-red">${this.escapeHtml(e)}</span>`).join('')}
            </div>
          ` : ''}

          ${intent.priceRange ? `
            <div class="cs-budget">
              <span class="cs-icon-small">💰</span>
              Budget: $${intent.priceRange.min || 0} - $${intent.priceRange.max}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  renderCurrentProduct(currentProduct, analysis) {
    if (!currentProduct || !currentProduct.name) {
      return '';
    }

    const matchScore = analysis?.matchScore || 0;
    const matchClass = matchScore >= 80 ? 'excellent' : matchScore >= 60 ? 'good' : matchScore >= 40 ? 'fair' : 'poor';
    
    return `
      <div class="cs-section cs-current-product">
        <div class="cs-section-header">
          <span class="cs-icon">🔍</span>
          <span>This Product</span>
          <div class="cs-match-badge cs-match-${matchClass}">${matchScore}% Match</div>
        </div>
        
        <div class="cs-product-name">${this.escapeHtml(currentProduct.name)}</div>
        ${currentProduct.price ? `<div class="cs-product-price">$${currentProduct.price}</div>` : ''}

        ${analysis?.matches?.length ? `
          <div class="cs-analysis-section">
            <div class="cs-analysis-title cs-positive">✓ Matches your criteria:</div>
            <ul class="cs-analysis-list">
              ${analysis.matches.map(m => `<li>${this.escapeHtml(m)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}

        ${analysis?.concerns?.length ? `
          <div class="cs-analysis-section">
            <div class="cs-analysis-title cs-negative">⚠ Potential concerns:</div>
            <ul class="cs-analysis-list cs-concerns-list">
              ${analysis.concerns.map(c => `<li>${this.escapeHtml(c)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}

        ${analysis?.verdict ? `
          <div class="cs-verdict">
            <strong>Verdict:</strong> ${this.escapeHtml(analysis.verdict)}
          </div>
        ` : ''}
      </div>
    `;
  }

  renderRecommendations(recommendations) {
    const products = recommendations?.top_products || recommendations || [];
    
    if (!products || products.length === 0) {
      return '';
    }

    return `
      <div class="cs-section cs-recommendations">
        <div class="cs-section-header">
          <span class="cs-icon">⭐</span>
          <span>Better Matches on This Page</span>
        </div>
        
        <div class="cs-products-list">
          ${products.slice(0, 5).map((p, i) => this.renderProductCard(p, i)).join('')}
      </div>

        ${recommendations?.analysis ? `
          <div class="cs-overall-analysis">
            <strong>Analysis:</strong> ${this.escapeHtml(recommendations.analysis)}
          </div>
        ` : ''}
      </div>
    `;
  }

  renderProductCard(product, index) {
    const matchClass = product.match >= 80 ? 'excellent' : product.match >= 60 ? 'good' : product.match >= 40 ? 'fair' : 'poor';
    
    return `
      <div class="cs-product-card" data-index="${index}">
        <div class="cs-card-header">
          <div class="cs-rank">#${index + 1}</div>
          <div class="cs-match-score cs-match-${matchClass}">${product.match}%</div>
        </div>
        
        <div class="cs-card-name">${this.escapeHtml(product.name)}</div>
        
        ${product.why ? `
          <div class="cs-card-why">${this.escapeHtml(product.why)}</div>
        ` : ''}

        ${product.matches?.length ? `
          <div class="cs-card-tags">
            ${product.matches.slice(0, 2).map(m => `<span class="cs-mini-tag cs-tag-green">✓ ${this.escapeHtml(m)}</span>`).join('')}
          </div>
        ` : ''}

        ${product.concerns?.length ? `
          <div class="cs-card-concerns">
            ${product.concerns.slice(0, 2).map(c => `<span class="cs-mini-tag cs-tag-orange">⚠ ${this.escapeHtml(c)}</span>`).join('')}
          </div>
        ` : ''}

        ${product.url ? `
          <button class="cs-view-btn" data-url="${this.escapeHtml(product.url)}">View Product →</button>
      ` : ''}
      </div>
    `;
  }

  injectStyles() {
    if (document.getElementById('chatshop-styles')) return;

    const style = document.createElement('style');
    style.id = 'chatshop-styles';
    style.textContent = `
      .chatshop-popup {
        position: fixed;
        top: 16px;
        right: 16px;
        width: 400px;
        max-height: calc(100vh - 32px);
        background: #0f0f12;
        border-radius: 16px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.1);
        z-index: 2147483647;
        font-family: 'SF Pro Display', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        color: #e4e4e7;
        overflow: hidden;
        animation: cs-slideIn 0.4s cubic-bezier(0.16, 1, 0.3, 1);
      }

      .chatshop-popup.cs-minimized {
        width: 200px;
        max-height: 48px;
      }

      .chatshop-popup.cs-minimized .cs-body,
      .chatshop-popup.cs-minimized .cs-footer {
        display: none;
      }

      @keyframes cs-slideIn {
        from {
          transform: translateX(100%) scale(0.9);
          opacity: 0;
        }
        to {
          transform: translateX(0) scale(1);
          opacity: 1;
        }
      }

      @keyframes cs-slideOut {
        to {
          transform: translateX(100%) scale(0.9);
          opacity: 0;
        }
      }

      /* Header */
      .cs-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 16px;
        background: linear-gradient(135deg, #7c3aed 0%, #6366f1 100%);
        border-bottom: 1px solid rgba(255,255,255,0.1);
      }

      .cs-header-left {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .cs-logo {
        font-size: 20px;
      }

      .cs-title {
        font-weight: 700;
        font-size: 16px;
        color: white;
        letter-spacing: -0.3px;
      }

      .cs-header-actions {
        display: flex;
        gap: 4px;
      }

      .cs-btn-icon {
        width: 28px;
        height: 28px;
        border: none;
        background: rgba(255,255,255,0.15);
        color: white;
        border-radius: 6px;
        cursor: pointer;
        font-size: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.2s;
      }

      .cs-btn-icon:hover {
        background: rgba(255,255,255,0.25);
      }

      /* Body */
      .cs-body {
        max-height: calc(100vh - 140px);
        overflow-y: auto;
        scrollbar-width: thin;
        scrollbar-color: #3f3f46 transparent;
      }

      .cs-body::-webkit-scrollbar {
        width: 6px;
      }

      .cs-body::-webkit-scrollbar-thumb {
        background: #3f3f46;
        border-radius: 3px;
      }

      /* Sections */
      .cs-section {
        padding: 16px;
        border-bottom: 1px solid rgba(255,255,255,0.08);
      }

      .cs-section:last-child {
        border-bottom: none;
      }

      .cs-section-header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 12px;
        font-weight: 600;
        font-size: 13px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: #a1a1aa;
      }

      .cs-icon {
        font-size: 16px;
      }

      .cs-icon-small {
        font-size: 14px;
      }

      /* Context Section */
      .cs-context-empty {
        text-align: center;
        padding: 16px;
        color: #71717a;
      }

      .cs-hint {
        font-size: 12px;
        margin-top: 8px;
        color: #52525b;
      }

      .cs-product-type {
        font-size: 20px;
        font-weight: 700;
        color: white;
        margin-bottom: 8px;
        text-transform: capitalize;
      }

      .cs-summary {
        font-size: 14px;
        color: #a1a1aa;
        font-style: italic;
        margin-bottom: 12px;
        line-height: 1.5;
      }

      .cs-tags {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 10px;
        align-items: center;
      }

      .cs-tag-label {
        font-size: 11px;
        color: #71717a;
        margin-right: 4px;
      }

      .cs-tag {
        padding: 4px 10px;
        border-radius: 12px;
        font-size: 12px;
        font-weight: 500;
      }

      .cs-tag-green {
        background: rgba(34, 197, 94, 0.15);
        color: #4ade80;
        border: 1px solid rgba(34, 197, 94, 0.3);
      }

      .cs-tag-red {
        background: rgba(239, 68, 68, 0.15);
        color: #f87171;
        border: 1px solid rgba(239, 68, 68, 0.3);
      }

      .cs-tag-orange {
        background: rgba(251, 146, 60, 0.15);
        color: #fb923c;
        border: 1px solid rgba(251, 146, 60, 0.3);
      }

      .cs-budget {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 14px;
        color: #fbbf24;
        margin-top: 8px;
      }

      /* Page Status Section */
      .cs-page-status {
        background: rgba(99, 102, 241, 0.1);
        border: 1px solid rgba(99, 102, 241, 0.2);
        border-radius: 12px;
        margin: 0 16px 16px 16px;
        padding: 14px !important;
      }

      .cs-status-badge {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 10px;
      }

      .cs-status-icon {
        font-size: 18px;
      }

      .cs-status-text {
        font-weight: 600;
        font-size: 14px;
        color: white;
      }

      .cs-brand-badge {
        background: linear-gradient(135deg, #7c3aed, #6366f1);
        padding: 3px 10px;
        border-radius: 12px;
        font-size: 11px;
        font-weight: 600;
        color: white;
        margin-left: auto;
      }

      .cs-relevance {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 13px;
        color: #4ade80;
        margin-bottom: 8px;
      }

      .cs-suggested-action {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        background: rgba(251, 191, 36, 0.1);
        border: 1px solid rgba(251, 191, 36, 0.2);
        border-radius: 8px;
        padding: 10px 12px;
        font-size: 13px;
        color: #fbbf24;
        line-height: 1.4;
      }

      .cs-action-icon {
        flex-shrink: 0;
      }

      /* Current Product Section */
      .cs-match-badge {
        margin-left: auto;
        padding: 4px 10px;
        border-radius: 8px;
        font-size: 12px;
        font-weight: 700;
      }

      .cs-match-excellent { background: rgba(34, 197, 94, 0.2); color: #4ade80; }
      .cs-match-good { background: rgba(59, 130, 246, 0.2); color: #60a5fa; }
      .cs-match-fair { background: rgba(251, 146, 60, 0.2); color: #fb923c; }
      .cs-match-poor { background: rgba(239, 68, 68, 0.2); color: #f87171; }

      .cs-product-name {
        font-size: 16px;
        font-weight: 600;
        color: white;
        margin-bottom: 4px;
        line-height: 1.4;
      }

      .cs-product-price {
        font-size: 18px;
        font-weight: 700;
        color: #10b981;
        margin-bottom: 12px;
      }

      .cs-analysis-section {
        margin-top: 12px;
      }

      .cs-analysis-title {
        font-size: 12px;
        font-weight: 600;
        margin-bottom: 6px;
      }

      .cs-analysis-title.cs-positive { color: #4ade80; }
      .cs-analysis-title.cs-negative { color: #fb923c; }

      .cs-analysis-list {
        margin: 0;
        padding-left: 20px;
        font-size: 13px;
        color: #a1a1aa;
        line-height: 1.6;
      }

      .cs-concerns-list li {
        color: #fb923c;
      }

      .cs-verdict {
        margin-top: 12px;
        padding: 12px;
        background: rgba(99, 102, 241, 0.1);
        border-radius: 8px;
        font-size: 13px;
        color: #c4b5fd;
        border-left: 3px solid #6366f1;
      }

      /* Recommendations Section */
      .cs-products-list {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .cs-product-card {
        background: rgba(255,255,255,0.03);
        border: 1px solid rgba(255,255,255,0.08);
        border-radius: 12px;
        padding: 12px;
        transition: all 0.2s;
      }

      .cs-product-card:hover {
        background: rgba(255,255,255,0.06);
        border-color: rgba(99, 102, 241, 0.3);
      }

      .cs-card-header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
      }

      .cs-rank {
        width: 24px;
        height: 24px;
        background: linear-gradient(135deg, #7c3aed, #6366f1);
        border-radius: 6px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-weight: 700;
        color: white;
      }

      .cs-match-score {
        padding: 3px 8px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 700;
      }

      .cs-card-name {
        font-size: 14px;
        font-weight: 600;
        color: white;
        margin-bottom: 6px;
        line-height: 1.4;
      }

      .cs-card-why {
        font-size: 12px;
        color: #a1a1aa;
        margin-bottom: 8px;
        line-height: 1.5;
      }

      .cs-card-tags, .cs-card-concerns {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        margin-bottom: 6px;
      }

      .cs-mini-tag {
        padding: 2px 8px;
        border-radius: 6px;
        font-size: 10px;
        font-weight: 500;
      }

      .cs-view-btn {
        width: 100%;
        padding: 8px 12px;
        background: linear-gradient(135deg, #7c3aed 0%, #6366f1 100%);
        color: white;
        border: none;
        border-radius: 8px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        margin-top: 8px;
        transition: all 0.2s;
      }

      .cs-view-btn:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(99, 102, 241, 0.4);
      }

      .cs-overall-analysis {
        margin-top: 16px;
        padding: 12px;
        background: rgba(99, 102, 241, 0.08);
        border-radius: 8px;
        font-size: 12px;
        color: #a1a1aa;
        line-height: 1.5;
      }

      /* Footer */
      .cs-footer {
        padding: 10px 16px;
        background: rgba(0,0,0,0.3);
        text-align: center;
      }

      .cs-powered {
        font-size: 11px;
        color: #52525b;
      }
    `;
    document.head.appendChild(style);
  }

  attachEventListeners(data) {
    // Close button
    const closeBtn = this.popup.querySelector('.cs-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.dismiss());
    }

    // Minimize button
    const minBtn = this.popup.querySelector('.cs-minimize');
    if (minBtn) {
      minBtn.addEventListener('click', () => this.toggleMinimize());
    }

    // View product buttons
    this.popup.querySelectorAll('.cs-view-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const url = e.target.dataset.url;
        if (url) {
          window.location.href = url;
        }
      });
    });
  }

  toggleMinimize() {
    this.isMinimized = !this.isMinimized;
    this.popup.classList.toggle('cs-minimized', this.isMinimized);
    
    const minBtn = this.popup.querySelector('.cs-minimize');
    if (minBtn) {
      minBtn.textContent = this.isMinimized ? '+' : '−';
    }
  }

  update(data) {
    if (this.popup) {
      this.popup.innerHTML = this.renderContent(data);
      this.attachEventListeners(data);
    }
  }

  dismiss() {
    if (this.popup) {
      this.popup.style.animation = 'cs-slideOut 0.3s ease-out forwards';
      setTimeout(() => {
        if (this.popup && this.popup.parentNode) {
          this.popup.remove();
        }
        this.isVisible = false;
        this.popup = null;
      }, 300);
    }
  }

  escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = String(text);
    return div.innerHTML;
  }
}

// Popup Script - Main Extension UI
// Displays shopping context and page analysis

document.addEventListener('DOMContentLoaded', async () => {
  await updateAll();

  document.getElementById('settingsBtn').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  document.getElementById('refreshBtn').addEventListener('click', async () => {
    document.getElementById('refreshBtn').textContent = '⏳ Loading...';
    await updateAll();
    document.getElementById('refreshBtn').textContent = '🔄 Refresh';
  });

  // Auto-refresh when popup opens
  setInterval(updateAll, 5000);
});

async function updateAll() {
  await updateStatus();
  await updateContext();
  await updatePageAnalysis();
}

async function updateStatus() {
  const statusBar = document.getElementById('statusBar');
  const statusText = document.getElementById('statusText');
  
  try {
    const { apiKey } = await chrome.storage.local.get('apiKey');
    
    if (apiKey) {
      statusBar.className = 'status-bar ready';
      statusText.textContent = 'Ready';
    } else {
      statusBar.className = 'status-bar warning';
      statusText.textContent = 'API key not configured';
    }
  } catch (error) {
    statusBar.className = 'status-bar error';
    statusText.textContent = 'Error';
  }
}

async function updateContext() {
  const content = document.getElementById('contextContent');
  
  try {
    const { chatgpt_context } = await chrome.storage.local.get('chatgpt_context');
    
    if (!chatgpt_context || !chatgpt_context.isProductResearch) {
      content.innerHTML = `
        <div class="empty-state">
          <p>No shopping research detected</p>
          <p class="hint">Open ChatGPT and discuss products you want to buy</p>
        </div>
      `;
      return;
    }

    const intent = chatgpt_context.shoppingIntent || chatgpt_context;
    const timeAgo = getTimeAgo(chatgpt_context.lastUpdated);

    content.innerHTML = `
      <div class="context-card">
        ${intent.productType ? `
          <div class="product-type">${escapeHtml(intent.productType)}</div>
        ` : ''}
        
        ${intent.summary ? `
          <div class="summary">"${escapeHtml(intent.summary)}"</div>
        ` : ''}

        ${intent.requirements?.length ? `
          <div class="tags-group">
            <span class="tags-label">✓ Must have:</span>
            <div class="tags">
              ${intent.requirements.map(r => `<span class="tag tag-green">${escapeHtml(r)}</span>`).join('')}
            </div>
          </div>
        ` : ''}

        ${intent.exclusions?.length ? `
          <div class="tags-group">
            <span class="tags-label">✗ Avoid:</span>
            <div class="tags">
              ${intent.exclusions.map(e => `<span class="tag tag-red">${escapeHtml(e)}</span>`).join('')}
            </div>
          </div>
        ` : ''}

        ${intent.priceRange ? `
          <div class="budget">
            💰 Budget: $${intent.priceRange.min || 0} - $${intent.priceRange.max}
          </div>
        ` : ''}

        <div class="meta">Updated ${timeAgo}</div>
      </div>
    `;
  } catch (error) {
    content.innerHTML = `<div class="error">Error loading context</div>`;
  }
}

async function updatePageAnalysis() {
  const pageContent = document.getElementById('pageContent');
  const productSection = document.getElementById('productSection');
  const productContent = document.getElementById('productContent');
  const recsSection = document.getElementById('recommendationsSection');
  const recsContent = document.getElementById('recommendationsContent');

  try {
    const { current_page_analysis } = await chrome.storage.local.get('current_page_analysis');

    if (!current_page_analysis) {
      pageContent.innerHTML = `
        <div class="empty-state">
          <p>Navigate to a shopping page</p>
          <p class="hint">The extension will analyze products automatically</p>
        </div>
      `;
      productSection.classList.add('hidden');
      recsSection.classList.add('hidden');
      return;
    }

    const analysis = current_page_analysis;

    // Page info
    if (analysis.status === 'analyzing') {
      pageContent.innerHTML = `
        <div class="page-card">
          <div class="page-title">${escapeHtml(analysis.title)}</div>
          <div class="page-url">${escapeHtml(analysis.hostname)}</div>
          <div class="analyzing">
            <span class="spinner">⏳</span> Analyzing page...
          </div>
        </div>
      `;
      productSection.classList.add('hidden');
      recsSection.classList.add('hidden');
      return;
    }

    if (analysis.status === 'not_relevant') {
      pageContent.innerHTML = `
        <div class="page-card">
          <div class="page-title">${escapeHtml(analysis.title)}</div>
          <div class="page-url">${escapeHtml(analysis.hostname)}</div>
          <div class="not-relevant">Not a shopping page</div>
        </div>
      `;
      productSection.classList.add('hidden');
      recsSection.classList.add('hidden');
      return;
    }

    if (analysis.status === 'no_api_key') {
      pageContent.innerHTML = `
        <div class="page-card">
          <div class="warning-box">
            <strong>⚠️ API Key Required</strong>
            <p>Configure your OpenAI API key to enable AI analysis</p>
            <button id="configureKeyBtn" class="btn btn-primary">Configure Key</button>
          </div>
        </div>
      `;
      document.getElementById('configureKeyBtn')?.addEventListener('click', () => {
        chrome.runtime.openOptionsPage();
      });
      productSection.classList.add('hidden');
      recsSection.classList.add('hidden');
      return;
    }

    if (!analysis.hasContext) {
      pageContent.innerHTML = `
        <div class="page-card">
          <div class="page-title">${escapeHtml(analysis.title)}</div>
          <div class="page-url">${escapeHtml(analysis.hostname)}</div>
          <div class="no-context">
            <p>No shopping context available</p>
            <p class="hint">Chat with ChatGPT about what you're looking for first</p>
          </div>
        </div>
      `;
      productSection.classList.add('hidden');
      recsSection.classList.add('hidden');
      return;
    }

    // Full analysis available
    pageContent.innerHTML = `
      <div class="page-card">
        <div class="page-header">
          <div class="page-info">
            <div class="page-title">${escapeHtml(analysis.title?.substring(0, 50) || 'Unknown')}</div>
            <div class="page-url">${escapeHtml(analysis.hostname)}</div>
          </div>
          ${analysis.brandDetected ? `
            <span class="brand-badge">${escapeHtml(analysis.brandDetected)}</span>
          ` : ''}
        </div>

        ${analysis.pageType ? `
          <div class="page-type-badge">${getPageTypeLabel(analysis.pageType)}</div>
        ` : ''}

        ${analysis.relevanceReason ? `
          <div class="relevance">✓ ${escapeHtml(analysis.relevanceReason)}</div>
        ` : ''}

        ${analysis.suggestedAction ? `
          <div class="suggested-action">
            👉 ${escapeHtml(analysis.suggestedAction)}
          </div>
        ` : ''}
      </div>
    `;

    // Product Analysis
    if (analysis.currentProduct || analysis.productAnalysis) {
      productSection.classList.remove('hidden');
      productContent.innerHTML = renderProductAnalysis(analysis.currentProduct, analysis.productAnalysis);
    } else {
      productSection.classList.add('hidden');
    }

    // Recommendations
    if (analysis.recommendations?.top_products?.length > 0) {
      recsSection.classList.remove('hidden');
      recsContent.innerHTML = renderRecommendations(analysis.recommendations);
    } else {
      recsSection.classList.add('hidden');
    }

  } catch (error) {
    console.error('Error updating page analysis:', error);
    pageContent.innerHTML = `<div class="error">Error loading analysis</div>`;
  }
}

function renderProductAnalysis(product, analysis) {
  if (!product && !analysis) return '';

  const matchScore = analysis?.matchScore || 0;
  const matchClass = matchScore >= 80 ? 'excellent' : matchScore >= 60 ? 'good' : matchScore >= 40 ? 'fair' : 'poor';

  return `
    <div class="product-analysis-card">
      ${product?.image ? `
        <img src="${escapeHtml(product.image)}" class="product-image" alt="Product">
      ` : ''}
      
      <div class="product-info">
        ${product?.name ? `<div class="product-name">${escapeHtml(product.name)}</div>` : ''}
        ${product?.price ? `<div class="product-price">$${product.price}</div>` : ''}
      </div>

      ${analysis ? `
        <div class="match-score match-${matchClass}">
          <span class="score-value">${matchScore}%</span>
          <span class="score-label">Match</span>
        </div>

        ${analysis.matches?.length ? `
          <div class="analysis-group positive">
            <div class="analysis-label">✓ Matches:</div>
            <ul>${analysis.matches.map(m => `<li>${escapeHtml(m)}</li>`).join('')}</ul>
          </div>
        ` : ''}

        ${analysis.concerns?.length ? `
          <div class="analysis-group negative">
            <div class="analysis-label">⚠ Concerns:</div>
            <ul>${analysis.concerns.map(c => `<li>${escapeHtml(c)}</li>`).join('')}</ul>
          </div>
        ` : ''}

        ${analysis.verdict ? `
          <div class="verdict">
            <strong>Verdict:</strong> ${escapeHtml(analysis.verdict)}
          </div>
        ` : ''}

        ${analysis.recommendation ? `
          <div class="recommendation recommendation-${analysis.recommendation}">
            ${getRecommendationLabel(analysis.recommendation)}
          </div>
        ` : ''}
      ` : ''}
    </div>
  `;
}

function renderRecommendations(recommendations) {
  const products = recommendations.top_products || [];
  
  let html = '<div class="recommendations-list">';
  
  products.forEach((p, i) => {
    const matchClass = p.match >= 80 ? 'excellent' : p.match >= 60 ? 'good' : p.match >= 40 ? 'fair' : 'poor';
    
    html += `
      <div class="rec-card">
        <div class="rec-header">
          <span class="rec-rank">#${i + 1}</span>
          <span class="rec-match match-${matchClass}">${p.match}%</span>
        </div>
        <div class="rec-name">${escapeHtml(p.name)}</div>
        ${p.why ? `<div class="rec-why">${escapeHtml(p.why)}</div>` : ''}
        ${p.matches?.length ? `
          <div class="rec-tags">
            ${p.matches.slice(0, 2).map(m => `<span class="mini-tag tag-green">✓ ${escapeHtml(m)}</span>`).join('')}
          </div>
        ` : ''}
        ${p.concerns?.length ? `
          <div class="rec-tags">
            ${p.concerns.slice(0, 1).map(c => `<span class="mini-tag tag-orange">⚠ ${escapeHtml(c)}</span>`).join('')}
          </div>
        ` : ''}
      </div>
    `;
  });
  
  html += '</div>';

  if (recommendations.analysis) {
    html += `<div class="overall-analysis">${escapeHtml(recommendations.analysis)}</div>`;
  }

  return html;
}

function getPageTypeLabel(type) {
  const labels = {
    'brand_homepage': '🏠 Brand Website',
    'product_detail': '📦 Product Page',
    'product_listing': '📋 Product Listing',
    'category': '📁 Category',
    'retailer': '🛒 Retailer'
  };
  return labels[type] || '🔍 Shopping Page';
}

function getRecommendationLabel(rec) {
  const labels = {
    'buy': '✅ Recommended',
    'consider': '🤔 Consider',
    'skip': '❌ Skip',
    'browse_products': '👀 Browse Products',
    'need_more_info': '❓ Need More Info'
  };
  return labels[rec] || rec;
}

function getTimeAgo(timestamp) {
  if (!timestamp) return 'never';
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 10) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}

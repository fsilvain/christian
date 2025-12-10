// OpenAI API Client
// Handles conversation analysis, page analysis, and product ranking

class OpenAIClient {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseURL = 'https://api.openai.com/v1';
  }

  /**
   * Analyze a conversation to determine if it's product research
   */
  async analyzeShoppingIntent(conversation) {
    const conversationText = conversation
      .slice(-15)
      .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content.substring(0, 500)}`)
      .join('\n\n');

    const prompt = `Analyze this conversation and determine if the user is researching a product to buy.

CONVERSATION:
${conversationText}

Respond with JSON only:
{
  "isProductResearch": true/false,
  "productType": "type of product or null",
  "requirements": ["specific requirements"],
  "exclusions": ["things to avoid"],
  "priceRange": { "min": number, "max": number } or null,
  "preferences": ["preferred features"],
  "summary": "what user is looking for",
  "confidence": "high/medium/low"
}`;

    return await this.callAPI(prompt, 'shopping intent analyzer');
  }

  /**
   * Analyze ANY web page to determine if it's shopping-related
   * and evaluate products against user's criteria
   */
  async analyzePage(shoppingIntent, pageData) {
    const requirements = this.buildRequirementsSummary(shoppingIntent);
    
    // Build product info from page data
    let productInfo = '';
    if (pageData.structuredProducts?.length > 0) {
      productInfo = pageData.structuredProducts.map(p => 
        `- ${p.name} ($${p.price || 'unknown'}) ${p.brand ? '- ' + p.brand : ''}`
      ).join('\n');
    } else if (pageData.products?.length > 0) {
      productInfo = pageData.products.map(p => 
        `- ${p.name} ($${p.price || 'unknown'})`
      ).join('\n');
    }

    const prompt = `Analyze this web page and determine:
1. Is this a shopping/product page?
2. If yes, analyze the product(s) against the user's shopping criteria

USER'S SHOPPING CRITERIA:
${requirements}

PAGE DATA:
URL: ${pageData.url}
Title: ${pageData.title}
Has structured product data: ${pageData.hasStructuredData}
Has add-to-cart buttons: ${pageData.likelyProductPage}

${productInfo ? `PRODUCTS FOUND:\n${productInfo}` : ''}

PAGE CONTENT EXCERPT:
${pageData.pageText.substring(0, 1500)}

Respond with JSON:
{
  "isShoppingPage": true/false,
  "isProductPage": true/false,
  "pageType": "product_detail" | "product_listing" | "category" | "other",
  "product": {
    "name": "product name if found",
    "price": number or null,
    "description": "brief description",
    "brand": "brand if found"
  } or null,
  "productAnalysis": {
    "matchScore": 0-100,
    "matches": ["what matches user criteria"],
    "concerns": ["potential issues or things that don't match"],
    "verdict": "brief verdict",
    "recommendation": "buy/consider/skip/need_more_info"
  } or null,
  "recommendations": {
    "top_products": [],
    "analysis": "if multiple products, brief comparison"
  } or null
}`;

    return await this.callAPI(prompt, 'page analyzer');
  }

  /**
   * Rank multiple products against shopping criteria
   */
  async rankProducts(shoppingIntent, products) {
    const requirements = this.buildRequirementsSummary(shoppingIntent);
    
    const productList = products.slice(0, 20).map((p, i) => 
      `${i + 1}. ${p.name} - ${p.price ? '$' + p.price : 'price unknown'}${p.description ? ' - ' + p.description.substring(0, 100) : ''}`
    ).join('\n');

    const prompt = `Rank these products against the user's shopping criteria.

USER'S CRITERIA:
${requirements}

PRODUCTS:
${productList}

Return JSON with top 5 matches:
{
  "top_products": [
    {
      "name": "product name",
      "match": 0-100,
      "matches": ["criteria it meets"],
      "concerns": ["issues"],
      "why": "brief reason"
    }
  ],
  "analysis": "brief overall analysis"
}`;

    return await this.callAPI(prompt, 'product ranker');
  }

  /**
   * Helper: Build requirements summary from shopping intent
   */
  buildRequirementsSummary(shoppingIntent) {
    const parts = [];
    
    if (shoppingIntent.productType) {
      parts.push(`Product: ${shoppingIntent.productType}`);
    }
    if (shoppingIntent.requirements?.length) {
      parts.push(`Must have: ${shoppingIntent.requirements.join(', ')}`);
    }
    if (shoppingIntent.exclusions?.length) {
      parts.push(`Avoid: ${shoppingIntent.exclusions.join(', ')}`);
    }
    if (shoppingIntent.priceRange) {
      parts.push(`Budget: $${shoppingIntent.priceRange.min || 0} - $${shoppingIntent.priceRange.max}`);
    }
    if (shoppingIntent.preferences?.length) {
      parts.push(`Preferences: ${shoppingIntent.preferences.join(', ')}`);
    }
    if (shoppingIntent.summary) {
      parts.push(`Summary: ${shoppingIntent.summary}`);
    }

    return parts.join('\n') || 'No specific criteria provided';
  }

  /**
   * Helper: Make API call with error handling
   */
  async callAPI(prompt, role) {
    try {
      const response = await fetch(`${this.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4-turbo-preview',
          messages: [
            {
              role: 'system',
              content: `You are a ${role}. Always respond with valid JSON only.`
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.2,
          max_tokens: 1000,
          response_format: { type: 'json_object' }
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || `API error: ${response.statusText}`);
      }

      const data = await response.json();
      return JSON.parse(data.choices[0].message.content);
    } catch (error) {
      console.error(`[OpenAI] ${role} error:`, error);
      throw error;
    }
  }
}

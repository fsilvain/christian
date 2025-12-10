// OpenAI API Client
// Handles conversation analysis, product analysis, and product ranking requests

class OpenAIClient {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseURL = 'https://api.openai.com/v1';
  }

  /**
   * Analyze a conversation to determine if it's product research
   * and extract structured shopping intent
   */
  async analyzeShoppingIntent(conversation) {
    // Format conversation for analysis
    const conversationText = conversation
      .slice(-15) // Last 15 messages for context
      .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content.substring(0, 500)}`)
      .join('\n\n');

    const prompt = `Analyze this conversation and determine if the user is researching a product to buy.

CONVERSATION:
${conversationText}

Respond with JSON only:
{
  "isProductResearch": true/false,
  "productType": "type of product or null",
  "requirements": ["list of specific requirements mentioned"],
  "exclusions": ["things to avoid"],
  "priceRange": { "min": number, "max": number } or null,
  "preferences": ["preferred features or brands"],
  "summary": "brief summary of what user is looking for",
  "confidence": "high/medium/low"
}`;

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
              content: 'You are a shopping intent analyzer. Analyze conversations to identify product research and extract structured shopping criteria. Always respond with valid JSON only.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.2,
          max_tokens: 500,
          response_format: { type: 'json_object' }
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || `API error: ${response.statusText}`);
      }

      const data = await response.json();
      const result = JSON.parse(data.choices[0].message.content);
      
      console.log('[OpenAI] Shopping intent analysis:', result);
      return result;
    } catch (error) {
      console.error('[OpenAI] Analysis error:', error);
      throw error;
    }
  }

  /**
   * Analyze a single product against the user's shopping intent
   * Returns detailed match analysis with score, matches, and concerns
   */
  async analyzeProduct(shoppingIntent, product) {
    const requirements = this.buildRequirementsSummary(shoppingIntent);
    
    const prompt = `Analyze how well this product matches the user's shopping criteria.

USER'S SHOPPING CRITERIA:
${requirements}

PRODUCT:
Name: ${product.name}
Price: ${product.price ? '$' + product.price : 'Unknown'}
${product.description ? 'Description: ' + product.description.substring(0, 500) : ''}
${product.brand ? 'Brand: ' + product.brand : ''}

Analyze the product and respond with JSON:
{
  "matchScore": 0-100,
  "matches": ["specific criteria this product meets"],
  "concerns": ["potential issues or missing information"],
  "verdict": "brief verdict - is this a good match and why/why not",
  "recommendation": "buy/consider/skip"
}

Be specific about matches and concerns based on the product name and any available details. If you don't have enough info to determine something, note it as a concern.`;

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
              content: 'You are a product analysis assistant. Analyze products against user criteria and provide detailed, specific feedback. Always respond with valid JSON only.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.3,
          max_tokens: 500,
          response_format: { type: 'json_object' }
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || `API error: ${response.statusText}`);
      }

      const data = await response.json();
      const result = JSON.parse(data.choices[0].message.content);
      
      console.log('[OpenAI] Product analysis:', result);
      return result;
    } catch (error) {
      console.error('[OpenAI] Product analysis error:', error);
      throw error;
    }
  }

  /**
   * Rank products against user's shopping intent
   */
  async rankProducts(shoppingIntent, products) {
    const prompt = this.buildRankingPrompt(shoppingIntent, products);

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
              content: 'You are a product ranking assistant. Analyze products against user criteria and return JSON only. Be specific about why each product matches or doesn\'t match.'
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
      const result = JSON.parse(data.choices[0].message.content);
      return result;
    } catch (error) {
      console.error('[OpenAI] Ranking error:', error);
      throw error;
    }
  }

  buildRequirementsSummary(shoppingIntent) {
    const parts = [];
    
    if (shoppingIntent.productType) {
      parts.push(`Product type: ${shoppingIntent.productType}`);
    }
    if (shoppingIntent.requirements?.length) {
      parts.push(`Must have: ${shoppingIntent.requirements.join(', ')}`);
    }
    if (shoppingIntent.exclusions?.length) {
      parts.push(`Must NOT have: ${shoppingIntent.exclusions.join(', ')}`);
    }
    if (shoppingIntent.priceRange) {
      parts.push(`Price range: $${shoppingIntent.priceRange.min || 0} - $${shoppingIntent.priceRange.max}`);
    }
    if (shoppingIntent.preferences?.length) {
      parts.push(`Preferences: ${shoppingIntent.preferences.join(', ')}`);
    }
    if (shoppingIntent.summary) {
      parts.push(`Summary: ${shoppingIntent.summary}`);
    }

    return parts.join('\n');
  }

  buildRankingPrompt(shoppingIntent, products) {
    const requirements = this.buildRequirementsSummary(shoppingIntent);

    // Limit to top 20 products for speed
    const productList = products.slice(0, 20).map((p, i) => 
      `${i + 1}. ${p.name} - ${p.price ? '$' + p.price : 'price unknown'}${p.description ? ' - ' + p.description.substring(0, 100) : ''}`
    ).join('\n');

    return `
USER'S SHOPPING CRITERIA:
${requirements}

PRODUCTS ON PAGE:
${productList}

Rank the top 5 products that BEST match the user's criteria. Consider:
- How well each product meets the requirements
- Whether it avoids the exclusions
- Price within range
- Overall fit for what the user is looking for

Return JSON:
{
  "top_products": [
    {
      "name": "exact product name from list",
      "match": 95,
      "matches": ["requirement it matches"],
      "concerns": ["potential issues or missing info"],
      "why": "brief reason why this is a good match",
      "url": "url if available"
    }
  ],
  "analysis": "brief overall analysis of the options"
}
    `.trim();
  }
}

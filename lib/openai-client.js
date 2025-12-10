// OpenAI API Client
// Handles product ranking requests

class OpenAIClient {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseURL = 'https://api.openai.com/v1';
  }

  async rankProducts(criteria, products) {
    const prompt = this.buildRankingPrompt(criteria, products);

    try {
      const response = await fetch(`${this.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4-turbo-preview', // or 'gpt-3.5-turbo' for testing
          messages: [
            {
              role: 'system',
              content: 'You are a product ranking assistant. Analyze products against user criteria and return JSON only.'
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
      console.error('[OpenAI] API error:', error);
      throw error;
    }
  }

  buildRankingPrompt(criteria, products) {
    // Limit to top 20 products for speed
    const productList = products.slice(0, 20).map(p => 
      `- ${p.name} (${p.price ? '$' + p.price : 'price unknown'})`
    ).join('\n');

    return `
User wants: ${JSON.stringify(criteria, null, 2)}

Products on page:
${productList}

Rank top 5 products matching the user's criteria. Return JSON:
{
  "top_products": [
    {
      "name": "product name",
      "match": 95,
      "why": "brief reason why it matches",
      "url": "product url if available"
    }
  ]
}
    `.trim();
  }
}

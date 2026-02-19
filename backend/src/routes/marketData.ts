import { Router, Request, Response } from 'express';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import marketDataService from '../services/marketDataService';
import coinMarketCapService from '../services/coinMarketCapService';

const router = Router();

// Get BEZY token price and market data
router.get('/bezy', asyncHandler(async (req: Request, res: Response) => {
  const bezyData = await marketDataService.getBezyPrice();

  res.json({
    success: true,
    data: {
      symbol: 'BEZY',
      name: 'BEZY Token',
      ...bezyData
    }
  });
}));

// Get simple price for specific coins
router.get('/price/:coinIds', asyncHandler(async (req: Request, res: Response) => {
  const { coinIds } = req.params;
  const { vs_currencies } = req.query;

  const coinList = coinIds.split(',').map(id => id.trim());
  const currencyList = typeof vs_currencies === 'string'
    ? vs_currencies.split(',').map(c => c.trim())
    : ['usd'];

  const priceData = await marketDataService.getSimplePrice(coinList, currencyList);

  res.json({
    success: true,
    data: priceData
  });
}));

// Get detailed market data for coins
router.get('/coins', asyncHandler(async (req: Request, res: Response) => {
  const {
    ids,
    vs_currency = 'usd',
    per_page = '100',
    page = '1'
  } = req.query;

  const coinIds = typeof ids === 'string'
    ? ids.split(',').map(id => id.trim())
    : [];

  const marketData = await marketDataService.getCoinsMarketData(
    coinIds,
    vs_currency as string,
    parseInt(per_page as string, 10),
    parseInt(page as string, 10)
  );

  res.json({
    success: true,
    data: marketData,
    pagination: {
      page: parseInt(page as string, 10),
      per_page: parseInt(per_page as string, 10),
      total: marketData.length
    }
  });
}));

// Get historical data for a specific coin
router.get('/history/:coinId', asyncHandler(async (req: Request, res: Response) => {
  const { coinId } = req.params;
  const { vs_currency = 'usd', days = '7' } = req.query;

  const historicalData = await marketDataService.getHistoricalData(
    coinId,
    vs_currency as string,
    parseInt(days as string, 10)
  );

  res.json({
    success: true,
    data: {
      coinId,
      vs_currency,
      days: parseInt(days as string, 10),
      ...historicalData
    }
  });
}));

// Get trending coins
router.get('/trending', asyncHandler(async (req: Request, res: Response) => {
  const trendingCoins = await marketDataService.getTrendingCoins();

  res.json({
    success: true,
    data: {
      trending: trendingCoins
    }
  });
}));

// Get global market data
router.get('/global', asyncHandler(async (req: Request, res: Response) => {
  const globalData = await marketDataService.getGlobalMarketData();

  res.json({
    success: true,
    data: globalData
  });
}));

// Get top cryptocurrencies by market cap
router.get('/top/:limit?', asyncHandler(async (req: Request, res: Response) => {
  const { limit = '10' } = req.params;

  const topCoins = await marketDataService.getTopCoins(parseInt(limit, 10));

  res.json({
    success: true,
    data: {
      limit: parseInt(limit, 10),
      coins: topCoins
    }
  });
}));

// Search for coins
router.get('/search/:query', asyncHandler(async (req: Request, res: Response) => {
  const { query } = req.params;

  if (!query || query.length < 2) {
    throw new AppError('Search query must be at least 2 characters long', 400);
  }

  const searchResults = await marketDataService.searchCoins(query);

  res.json({
    success: true,
    data: {
      query,
      ...searchResults
    }
  });
}));

// Get DeFi protocols market data
router.get('/defi', asyncHandler(async (req: Request, res: Response) => {
  const defiData = await marketDataService.getDefiProtocols();

  res.json({
    success: true,
    data: {
      protocols: defiData
    }
  });
}));

// Get music/creator economy tokens
router.get('/music-tokens', asyncHandler(async (req: Request, res: Response) => {
  const musicTokens = await marketDataService.getMusicCreatorTokens();

  res.json({
    success: true,
    data: {
      tokens: musicTokens
    }
  });
}));

// Get market summary for dashboard
router.get('/summary', asyncHandler(async (req: Request, res: Response) => {
  const marketSummary = await marketDataService.getMarketSummary();

  res.json({
    success: true,
    data: marketSummary
  });
}));

// Get portfolio value calculation (for user's holdings)
router.post('/portfolio', asyncHandler(async (req: Request, res: Response) => {
  const { holdings } = req.body;

  if (!Array.isArray(holdings)) {
    throw new AppError('Holdings must be an array', 400);
  }

  // Extract coin IDs from holdings
  const coinIds = holdings.map((holding: any) => holding.coinId);

  if (coinIds.length === 0) {
    return res.json({
      success: true,
      data: {
        totalValue: 0,
        holdings: [],
        totalChange24h: 0,
        totalChangePercent24h: 0
      }
    });
  }

  // Get current prices for all coins in portfolio
  const priceData = await marketDataService.getSimplePrice(coinIds);

  // Calculate portfolio value
  let totalValue = 0;
  let totalChange24h = 0;

  const portfolioHoldings = holdings.map((holding: any) => {
    const { coinId, amount } = holding;
    const coinData = priceData[coinId];

    if (!coinData) {
      return {
        ...holding,
        currentPrice: 0,
        value: 0,
        change24h: 0,
        changePercent24h: 0
      };
    }

    const currentPrice = coinData.usd;
    const value = amount * currentPrice;
    const change24h = (amount * currentPrice * coinData.usd_24h_change) / 100;

    totalValue += value;
    totalChange24h += change24h;

    return {
      ...holding,
      currentPrice,
      value,
      change24h,
      changePercent24h: coinData.usd_24h_change || 0
    };
  });

  const totalChangePercent24h = totalValue > 0 ? (totalChange24h / totalValue) * 100 : 0;

  res.json({
    success: true,
    data: {
      totalValue,
      holdings: portfolioHoldings,
      totalChange24h,
      totalChangePercent24h,
      lastUpdated: new Date().toISOString()
    }
  });
}));

// Get fear and greed index alternative (using market sentiment indicators)
router.get('/sentiment', asyncHandler(async (req: Request, res: Response) => {
  try {
    const [globalData, trendingCoins] = await Promise.all([
      marketDataService.getGlobalMarketData(),
      marketDataService.getTrendingCoins()
    ]);

    // Calculate basic sentiment score based on available data
    const marketCapChange = globalData.market_cap_change_percentage_24h_usd;
    let sentimentScore = 50; // Neutral baseline

    // Adjust sentiment based on market cap change
    if (marketCapChange > 5) {
      sentimentScore = 80; // Extreme Greed
    } else if (marketCapChange > 2) {
      sentimentScore = 70; // Greed
    } else if (marketCapChange > 0) {
      sentimentScore = 60; // Slight Greed
    } else if (marketCapChange > -2) {
      sentimentScore = 40; // Slight Fear
    } else if (marketCapChange > -5) {
      sentimentScore = 30; // Fear
    } else {
      sentimentScore = 20; // Extreme Fear
    }

    let sentimentLabel = 'Neutral';
    if (sentimentScore >= 75) sentimentLabel = 'Extreme Greed';
    else if (sentimentScore >= 65) sentimentLabel = 'Greed';
    else if (sentimentScore >= 55) sentimentLabel = 'Slight Greed';
    else if (sentimentScore >= 45) sentimentLabel = 'Neutral';
    else if (sentimentScore >= 35) sentimentLabel = 'Slight Fear';
    else if (sentimentScore >= 25) sentimentLabel = 'Fear';
    else sentimentLabel = 'Extreme Fear';

    res.json({
      success: true,
      data: {
        score: sentimentScore,
        label: sentimentLabel,
        marketCapChange24h: marketCapChange,
        trendingCoinsCount: trendingCoins.length,
        lastUpdated: new Date().toISOString(),
        note: 'Sentiment calculated based on market cap changes and trending data'
      }
    });
  } catch (error) {
    console.error('Error calculating market sentiment:', error);

    // Return neutral sentiment as fallback
    res.json({
      success: true,
      data: {
        score: 50,
        label: 'Neutral',
        marketCapChange24h: 0,
        trendingCoinsCount: 0,
        lastUpdated: new Date().toISOString(),
        note: 'Using fallback sentiment due to API limitations'
      }
    });
  }
}));

// ==================== COINMARKETCAP API ENDPOINTS ====================

// Get CoinMarketCap BEZY token data
router.get('/cmc/bezy', asyncHandler(async (req: Request, res: Response) => {
  const bezyData = await coinMarketCapService.getBezyData();

  res.json({
    success: true,
    data: {
      symbol: 'BEZY',
      name: 'BEZY Token',
      source: 'CoinMarketCap',
      ...bezyData
    }
  });
}));

// Get CoinMarketCap quotes for specific symbols
router.get('/cmc/quotes', asyncHandler(async (req: Request, res: Response) => {
  const { symbols } = req.query;

  if (!symbols) {
    throw new AppError('Symbols parameter is required', 400);
  }

  const symbolList = typeof symbols === 'string'
    ? symbols.split(',').map(s => s.trim().toUpperCase())
    : [];

  const quotesData = await coinMarketCapService.getQuotes(symbolList);

  res.json({
    success: true,
    data: {
      source: 'CoinMarketCap',
      quotes: quotesData
    }
  });
}));

// Get CoinMarketCap top cryptocurrencies
router.get('/cmc/listings', asyncHandler(async (req: Request, res: Response) => {
  const {
    start = '1',
    limit = '100'
  } = req.query;

  const startNum = parseInt(start as string, 10);
  const limitNum = parseInt(limit as string, 10);

  if (limitNum > 5000) {
    throw new AppError('Limit cannot exceed 5000', 400);
  }

  const listings = await coinMarketCapService.getListings(startNum, limitNum);

  res.json({
    success: true,
    data: {
      source: 'CoinMarketCap',
      listings,
      pagination: {
        start: startNum,
        limit: limitNum,
        total: listings.length
      }
    }
  });
}));

// Get CoinMarketCap global metrics
router.get('/cmc/global', asyncHandler(async (req: Request, res: Response) => {
  const globalMetrics = await coinMarketCapService.getGlobalMetrics();

  res.json({
    success: true,
    data: {
      source: 'CoinMarketCap',
      global: globalMetrics
    }
  });
}));

// Get CoinMarketCap trending/top gainers
router.get('/cmc/trending', asyncHandler(async (req: Request, res: Response) => {
  const trending = await coinMarketCapService.getTrending();

  res.json({
    success: true,
    data: {
      source: 'CoinMarketCap',
      trending
    }
  });
}));

// Get CoinMarketCap DeFi tokens
router.get('/cmc/defi', asyncHandler(async (req: Request, res: Response) => {
  const defiTokens = await coinMarketCapService.getDefiTokens();

  res.json({
    success: true,
    data: {
      source: 'CoinMarketCap',
      defi_tokens: defiTokens
    }
  });
}));

// Get CoinMarketCap music/entertainment tokens
router.get('/cmc/music-tokens', asyncHandler(async (req: Request, res: Response) => {
  const musicTokens = await coinMarketCapService.getMusicTokens();

  res.json({
    success: true,
    data: {
      source: 'CoinMarketCap',
      music_tokens: musicTokens
    }
  });
}));

// Compare data from both CoinGecko and CoinMarketCap
router.get('/compare/:symbol', asyncHandler(async (req: Request, res: Response) => {
  const { symbol } = req.params;

  if (!symbol) {
    throw new AppError('Symbol parameter is required', 400);
  }

  try {
    const [cgData, cmcData] = await Promise.all([
      marketDataService.getSimplePrice([symbol.toLowerCase()]),
      coinMarketCapService.getQuotes([symbol.toUpperCase()])
    ]);

    const cgPrice = cgData[symbol.toLowerCase()]?.usd;
    const cmcPrice = cmcData[symbol.toUpperCase()]?.quote?.USD?.price;

    res.json({
      success: true,
      data: {
        symbol: symbol.toUpperCase(),
        comparison: {
          coingecko: {
            price: cgPrice,
            source: 'CoinGecko',
            data: cgData[symbol.toLowerCase()]
          },
          coinmarketcap: {
            price: cmcPrice,
            source: 'CoinMarketCap',
            data: cmcData[symbol.toUpperCase()]
          },
          price_difference: cgPrice && cmcPrice ?
            Math.abs(cgPrice - cmcPrice) : null,
          price_difference_percentage: cgPrice && cmcPrice ?
            Math.abs((cgPrice - cmcPrice) / cgPrice * 100) : null
        }
      }
    });
  } catch (error) {
    console.error('Error comparing data sources:', error);
    throw new AppError('Failed to compare data from both sources', 500);
  }
}));

// Get aggregated market summary from both sources
router.get('/aggregated-summary', asyncHandler(async (req: Request, res: Response) => {
  try {
    const [cgSummary, cmcGlobal] = await Promise.all([
      marketDataService.getMarketSummary(),
      coinMarketCapService.getGlobalMetrics()
    ]);

    res.json({
      success: true,
      data: {
        coingecko: {
          source: 'CoinGecko',
          data: cgSummary
        },
        coinmarketcap: {
          source: 'CoinMarketCap',
          data: {
            totalMarketCap: cmcGlobal.quote.USD.total_market_cap,
            totalVolume: cmcGlobal.quote.USD.total_volume_24h,
            marketCapChange24h: cmcGlobal.quote.USD.total_market_cap_yesterday_percentage_change,
            btcDominance: cmcGlobal.btc_dominance,
            ethDominance: cmcGlobal.eth_dominance,
            activeCryptocurrencies: cmcGlobal.active_cryptocurrencies
          }
        },
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error fetching aggregated summary:', error);
    throw new AppError('Failed to fetch aggregated market summary', 500);
  }
}));

export default router;
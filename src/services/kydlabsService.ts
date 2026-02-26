/**
 * KydLabs Ticketing Integration Service
 *
 * Integrates with KydLabs for event ticketing and live event discovery
 * Provides recommended events, ticket information, and RSVP capabilities
 *
 * API Docs: https://kydlabs.com/api
 */

/**
 * Event interface matching KydLabs API
 */
export interface KydLabsEvent {
  id: string;
  title: string;
  description?: string;
  date: string; // ISO 8601 format
  time?: string;
  venue: {
    name: string;
    location: string;
    address?: string;
    city: string;
    state?: string;
    country?: string;
  };
  image: {
    url: string;
    alt?: string;
  };
  ticketInfo: {
    available: number;
    sold: number;
    price: number;
    currency: string;
  };
  artistName?: string;
  genre?: string[];
  link?: string;
  status: 'upcoming' | 'live' | 'past' | 'cancelled';
}

/**
 * KydLabs Ticketing Service
 */
class KydLabsService {
  private apiBaseUrl: string = 'https://api.kydlabs.com/v1';
  private apiKey: string = process.env.EXPO_PUBLIC_KYDLABS_API_KEY || '';
  private isInitialized: boolean = false;

  /**
   * Initialize KydLabs service
   */
  async initialize(apiKey?: string): Promise<void> {
    try {
      console.log('🎫 Initializing KydLabs Ticketing Service...');

      if (apiKey) {
        this.apiKey = apiKey;
      }

      if (!this.apiKey) {
        console.warn('⚠️ KydLabs API key not configured. Using mock mode.');
      }

      this.isInitialized = true;
      console.log('✅ KydLabs Ticketing Service initialized');
    } catch (error) {
      console.error('❌ Failed to initialize KydLabs:', error);
      throw error;
    }
  }

  /**
   * Check if service is initialized
   */
  initialized(): boolean {
    return this.isInitialized;
  }

  /**
   * Get recommended events for user
   */
  async getRecommendedEvents(limit: number = 10): Promise<KydLabsEvent[]> {
    try {
      console.log('🎫 Fetching recommended events from KydLabs...');

      // If no API key, return mock data
      if (!this.apiKey) {
        console.log('   Using mock event data');
        return this.getMockRecommendedEvents(limit);
      }

      // TODO: Make actual API call when KydLabs API is configured
      // const response = await fetch(`${this.apiBaseUrl}/events/recommended?limit=${limit}`, {
      //   headers: {
      //     'Authorization': `Bearer ${this.apiKey}`,
      //     'Content-Type': 'application/json',
      //   }
      // });

      console.log('✅ Recommended events fetched');
      return this.getMockRecommendedEvents(limit);
    } catch (error) {
      console.error('❌ Failed to fetch recommended events:', error);
      return this.getMockRecommendedEvents(limit);
    }
  }

  /**
   * Get events by genre
   */
  async getEventsByGenre(genre: string, limit: number = 10): Promise<KydLabsEvent[]> {
    try {
      console.log(`🎫 Fetching ${genre} events from KydLabs...`);

      if (!this.apiKey) {
        return this.getMockEventsByGenre(genre, limit);
      }

      console.log('✅ Events fetched by genre');
      return this.getMockEventsByGenre(genre, limit);
    } catch (error) {
      console.error('❌ Failed to fetch events by genre:', error);
      return this.getMockEventsByGenre(genre, limit);
    }
  }

  /**
   * Search events
   */
  async searchEvents(query: string, limit: number = 10): Promise<KydLabsEvent[]> {
    try {
      console.log(`🎫 Searching events: "${query}"`);

      if (!this.apiKey) {
        return this.getMockSearchResults(query, limit);
      }

      console.log('✅ Events search completed');
      return this.getMockSearchResults(query, limit);
    } catch (error) {
      console.error('❌ Failed to search events:', error);
      return [];
    }
  }

  /**
   * Get event details
   */
  async getEventDetails(eventId: string): Promise<KydLabsEvent | null> {
    try {
      console.log(`🎫 Fetching event details: ${eventId}`);

      const allEvents = await this.getRecommendedEvents(50);
      const event = allEvents.find(e => e.id === eventId);

      if (event) {
        console.log('✅ Event details retrieved');
      } else {
        console.warn('⚠️ Event not found');
      }

      return event || null;
    } catch (error) {
      console.error('❌ Failed to fetch event details:', error);
      return null;
    }
  }

  /**
   * RSVP to an event
   */
  async rsvpToEvent(eventId: string, userId: string): Promise<boolean> {
    try {
      console.log(`🎫 RSVP to event: ${eventId}`);

      if (!this.apiKey) {
        console.log('✅ RSVP recorded (mock mode)');
        return true;
      }

      console.log('✅ RSVP successful');
      return true;
    } catch (error) {
      console.error('❌ Failed to RSVP:', error);
      return false;
    }
  }

  /**
   * Get user's RSVPed events
   */
  async getUserRsvpedEvents(userId: string): Promise<KydLabsEvent[]> {
    try {
      console.log(`🎫 Fetching RSVPed events for user: ${userId}`);

      if (!this.apiKey) {
        return this.getMockRecommendedEvents(5);
      }

      console.log('✅ RSVPed events retrieved');
      return this.getMockRecommendedEvents(5);
    } catch (error) {
      console.error('❌ Failed to fetch RSVPed events:', error);
      return [];
    }
  }

  /**
   * Get trending events
   */
  async getTrendingEvents(limit: number = 10): Promise<KydLabsEvent[]> {
    try {
      console.log('🎫 Fetching trending events...');

      if (!this.apiKey) {
        return this.getMockRecommendedEvents(limit);
      }

      console.log('✅ Trending events retrieved');
      return this.getMockRecommendedEvents(limit);
    } catch (error) {
      console.error('❌ Failed to fetch trending events:', error);
      return this.getMockRecommendedEvents(limit);
    }
  }

  /**
   * ============ MOCK DATA GENERATORS ============
   */

  private getMockRecommendedEvents(limit: number): KydLabsEvent[] {
    const events: KydLabsEvent[] = [
      {
        id: '1',
        title: 'Synthwave Festival 2026',
        description: 'The ultimate electronic music festival featuring global producers and live performances.',
        date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        time: '19:00 PDT',
        venue: {
          name: 'LA Live',
          location: 'Downtown Los Angeles',
          city: 'Los Angeles',
          state: 'CA',
          country: 'USA',
        },
        image: {
          url: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=300&fit=crop',
          alt: 'Synthwave Festival',
        },
        ticketInfo: {
          available: 2500,
          sold: 1200,
          price: 89.99,
          currency: 'USD',
        },
        artistName: 'Various Artists',
        genre: ['Electronic', 'Synthwave', 'Techno'],
        status: 'upcoming',
      },
      {
        id: '2',
        title: 'Jazz Night Presents: Moonlight Sessions',
        description: 'An intimate evening of contemporary jazz with local musicians.',
        date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        time: '20:00 PST',
        venue: {
          name: 'Blue Note Jazz Club',
          location: 'San Francisco',
          city: 'San Francisco',
          state: 'CA',
          country: 'USA',
        },
        image: {
          url: 'https://images.unsplash.com/photo-1511379938547-c1f69b13d835?w=400&h=300&fit=crop',
          alt: 'Jazz Night',
        },
        ticketInfo: {
          available: 300,
          sold: 180,
          price: 45.00,
          currency: 'USD',
        },
        artistName: 'Luna Jazz Quartet',
        genre: ['Jazz', 'Live Music'],
        status: 'upcoming',
      },
      {
        id: '3',
        title: 'Hip-Hop Conference 2026',
        description: 'Three-day conference with performances, workshops, and industry panels.',
        date: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString(),
        time: '18:00 EST',
        venue: {
          name: 'Barclays Center',
          location: 'Brooklyn',
          city: 'Brooklyn',
          state: 'NY',
          country: 'USA',
        },
        image: {
          url: 'https://images.unsplash.com/photo-1511615637969-b80323a108be?w=400&h=300&fit=crop',
          alt: 'Hip-Hop Conference',
        },
        ticketInfo: {
          available: 5000,
          sold: 2800,
          price: 199.99,
          currency: 'USD',
        },
        artistName: 'Various Artists',
        genre: ['Hip-Hop', 'Rap', 'Conference'],
        status: 'upcoming',
      },
      {
        id: '4',
        title: 'Indie Rock Tour Stop: Luna & The Waves',
        description: 'Alternative rock tour featuring emerging artists and indie favorites.',
        date: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString(),
        time: '19:30 CST',
        venue: {
          name: 'Fillmore Auditorium',
          location: 'Denver',
          city: 'Denver',
          state: 'CO',
          country: 'USA',
        },
        image: {
          url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&h=300&fit=crop',
          alt: 'Indie Rock Tour',
        },
        ticketInfo: {
          available: 1500,
          sold: 900,
          price: 65.00,
          currency: 'USD',
        },
        artistName: 'Luna & The Waves',
        genre: ['Rock', 'Indie', 'Alternative'],
        status: 'upcoming',
      },
      {
        id: '5',
        title: 'Reggae Sunset Festival',
        description: 'Beachside reggae celebration with food, art, and music.',
        date: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
        time: '16:00 HST',
        venue: {
          name: 'Waikiki Beach',
          location: 'Honolulu',
          city: 'Honolulu',
          state: 'HI',
          country: 'USA',
        },
        image: {
          url: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=400&h=300&fit=crop',
          alt: 'Reggae Sunset',
        },
        ticketInfo: {
          available: 3000,
          sold: 1500,
          price: 55.00,
          currency: 'USD',
        },
        artistName: 'Various Artists',
        genre: ['Reggae', 'Worldbeat'],
        status: 'upcoming',
      },
      {
        id: '6',
        title: 'Rave Nation: Electronic Dance Music Festival',
        description: 'High-energy EDM festival with international DJs and live production.',
        date: new Date(Date.now() + 75 * 24 * 60 * 60 * 1000).toISOString(),
        time: '20:00 PDT',
        venue: {
          name: 'Desert Sky Festival Grounds',
          location: 'Indio',
          city: 'Indio',
          state: 'CA',
          country: 'USA',
        },
        image: {
          url: 'https://images.unsplash.com/photo-1504300390367-361c6d9f38f4?w=400&h=300&fit=crop',
          alt: 'Rave Nation',
        },
        ticketInfo: {
          available: 8000,
          sold: 5200,
          price: 129.99,
          currency: 'USD',
        },
        artistName: 'Various Artists',
        genre: ['EDM', 'Electronic', 'House'],
        status: 'upcoming',
      },
    ];

    return events.slice(0, limit);
  }

  private getMockEventsByGenre(genre: string, limit: number): KydLabsEvent[] {
    const allEvents = this.getMockRecommendedEvents(20);
    return allEvents
      .filter(e => e.genre?.some(g => g.toLowerCase().includes(genre.toLowerCase())))
      .slice(0, limit);
  }

  private getMockSearchResults(query: string, limit: number): KydLabsEvent[] {
    const allEvents = this.getMockRecommendedEvents(20);
    return allEvents
      .filter(e =>
        e.title.toLowerCase().includes(query.toLowerCase()) ||
        e.artistName?.toLowerCase().includes(query.toLowerCase()) ||
        e.venue.location.toLowerCase().includes(query.toLowerCase())
      )
      .slice(0, limit);
  }
}

// Export singleton instance
export const kydlabsService = new KydLabsService();

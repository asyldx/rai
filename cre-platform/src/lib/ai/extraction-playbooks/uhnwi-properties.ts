/**
 * UHNWI (Ultra High Net Worth Individual) Properties Extraction Playbook
 * For luxury residential properties, villas, estates
 */

export const uhnwiPropertiesPlaybook = {
  name: 'UHNWI Properties',
  description: 'Luxury residential properties for ultra-high-net-worth individuals',
  assetClass: 'uhnwi_residential',

  fields: {
    // Basic Information
    internal_name: { type: 'string', required: true, description: 'Property name or identifier' },
    property_type: { type: 'string', required: true, description: 'Villa, Estate, Penthouse, Mansion, etc.' },
    city: { type: 'string', required: true },
    country: { type: 'string', required: true },
    address: { type: 'string', required: false },
    postal_code: { type: 'string', required: false },

    // Financial Metrics
    asking_price: { type: 'number', required: true, description: 'Asking price in EUR' },
    price_per_sqm: { type: 'number', required: false },
    annual_costs: { type: 'number', required: false, description: 'Total annual operating costs' },
    property_tax: { type: 'number', required: false, description: 'Annual property tax' },

    // Property Details
    total_area_sqm: { type: 'number', required: true, description: 'Total interior area' },
    land_area_sqm: { type: 'number', required: false, description: 'Plot/land area' },
    number_of_bedrooms: { type: 'number', required: true },
    number_of_bathrooms: { type: 'number', required: false },
    number_of_floors: { type: 'number', required: false },
    year_built: { type: 'number', required: false },
    year_renovated: { type: 'number', required: false },

    // Luxury Features
    swimming_pool: { type: 'boolean', required: false },
    spa_wellness: { type: 'boolean', required: false },
    wine_cellar: { type: 'boolean', required: false },
    home_cinema: { type: 'boolean', required: false },
    gym_fitness: { type: 'boolean', required: false },
    staff_quarters: { type: 'boolean', required: false },
    garage_spaces: { type: 'number', required: false },
    helicopter_pad: { type: 'boolean', required: false },
    private_beach_access: { type: 'boolean', required: false },

    // Location & Views
    view_type: { type: 'array', required: false, description: 'Sea view, mountain view, city view, etc.' },
    waterfront: { type: 'boolean', required: false },
    gated_community: { type: 'boolean', required: false },
    distance_to_airport_km: { type: 'number', required: false },
    distance_to_city_center_km: { type: 'number', required: false },

    // Investment Details
    rental_potential_annual: { type: 'number', required: false, description: 'Estimated annual rental income' },
    property_condition: { type: 'string', required: false, description: 'Mint, Excellent, Good, Needs renovation' },
    architectural_style: { type: 'string', required: false, description: 'Modern, Mediterranean, Classic, Contemporary, etc.' },

    // Additional Information
    property_highlights: { type: 'array', required: true, description: 'Key selling points' },
    location_highlights: { type: 'array', required: false, description: 'Nearby amenities, attractions' },
    interior_features: { type: 'array', required: false, description: 'High-end finishes, smart home, etc.' },
    outdoor_features: { type: 'array', required: false, description: 'Gardens, terraces, outdoor spaces' },

    // Transaction Details
    legal_status: { type: 'string', required: false, description: 'Freehold, leasehold, etc.' },
    viewing_terms: { type: 'string', required: false },
    target_closing_date: { type: 'string', required: false, description: 'ISO date format' },
  },

  prompt: `Extract luxury residential property data from this document. Focus on:

**Property Characteristics:**
- Type (villa, estate, penthouse, etc.)
- Size (interior and land area)
- Number of bedrooms and bathrooms
- Year built and renovation history

**Luxury Amenities:**
- Swimming pool, spa, wine cellar
- Home cinema, gym, staff quarters
- Garage capacity, helicopter pad
- Private beach or waterfront access

**Location Premium:**
- View types (sea, mountain, city)
- Gated community status
- Proximity to airport and city center
- Waterfront property

**Financial Information:**
- Asking price and price per sqm
- Annual operating costs and property tax
- Rental income potential

**Investment Highlights:**
- Unique features and selling points
- Architectural style and condition
- Location advantages
- Interior and outdoor amenities

Extract all available data with confidence scores.`,
};

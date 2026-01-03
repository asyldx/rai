/**
 * Extraction Playbooks for Different Asset Classes
 * Each playbook defines the key metrics and fields to extract from documents
 */

export interface PlaybookField {
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  required: boolean;
  description?: string;
}

export interface ExtractionPlaybook {
  name: string;
  description: string;
  assetClass: string;
  fields: Record<string, PlaybookField>;
  prompt: string;
}

// UHNWI Properties Playbook
export const uhnwiPropertiesPlaybook: ExtractionPlaybook = {
  name: 'UHNWI Properties',
  description: 'Luxury residential properties for ultra-high-net-worth individuals',
  assetClass: 'uhnwi_properties',
  fields: {
    internal_name: { type: 'string', required: true, description: 'Property name' },
    property_type: { type: 'string', required: true, description: 'Villa, Estate, Penthouse' },
    city: { type: 'string', required: true },
    country: { type: 'string', required: true },
    asking_price: { type: 'number', required: true },
    total_area_sqm: { type: 'number', required: true },
    land_area_sqm: { type: 'number', required: false },
    number_of_bedrooms: { type: 'number', required: true },
    number_of_bathrooms: { type: 'number', required: false },
    year_built: { type: 'number', required: false },
    swimming_pool: { type: 'boolean', required: false },
    property_highlights: { type: 'array', required: true },
  },
  prompt: 'Extract luxury residential property data focusing on premium amenities, location features, and investment value.',
};

// Office Properties Playbook
export const officePlaybook: ExtractionPlaybook = {
  name: 'Office',
  description: 'Commercial office buildings and business centers',
  assetClass: 'office',
  fields: {
    internal_name: { type: 'string', required: true },
    city: { type: 'string', required: true },
    country: { type: 'string', required: true },
    asking_price: { type: 'number', required: true },
    net_yield: { type: 'number', required: false, description: 'Net yield percentage' },
    target_irr: { type: 'number', required: false, description: 'Target IRR percentage' },
    noi: { type: 'number', required: false, description: 'Net Operating Income' },
    total_area_sqm: { type: 'number', required: true },
    net_lettable_area_sqm: { type: 'number', required: false },
    year_built: { type: 'number', required: false },
    occupancy_rate: { type: 'number', required: false, description: 'Percentage' },
    wault_years: { type: 'number', required: false, description: 'Weighted Average Unexpired Lease Term' },
    number_of_floors: { type: 'number', required: false },
    parking_spaces: { type: 'number', required: false },
    building_class: { type: 'string', required: false, description: 'A, B, C grade' },
    major_tenants: { type: 'array', required: false },
    property_highlights: { type: 'array', required: true },
  },
  prompt: 'Extract office building data focusing on tenant mix, lease terms, occupancy, building quality, and location advantages.',
};

// Multifamily Residential Playbook
export const residentialPlaybook: ExtractionPlaybook = {
  name: 'Residential (Multifamily)',
  description: 'Apartment buildings and multifamily residential',
  assetClass: 'residential',
  fields: {
    internal_name: { type: 'string', required: true },
    city: { type: 'string', required: true },
    country: { type: 'string', required: true },
    asking_price: { type: 'number', required: true },
    net_yield: { type: 'number', required: false },
    noi: { type: 'number', required: false },
    total_area_sqm: { type: 'number', required: true },
    number_of_units: { type: 'number', required: true },
    year_built: { type: 'number', required: false },
    occupancy_rate: { type: 'number', required: false },
    average_rent_per_unit: { type: 'number', required: false },
    unit_mix: { type: 'object', required: false, description: 'Studios, 1BR, 2BR, 3BR+ breakdown' },
    property_highlights: { type: 'array', required: true },
  },
  prompt: 'Extract multifamily residential data focusing on unit mix, rental rates, occupancy, tenant profile, and location desirability.',
};

// Retail Playbook
export const retailPlaybook: ExtractionPlaybook = {
  name: 'Retail',
  description: 'Shopping centers, retail parks, high-street retail',
  assetClass: 'retail',
  fields: {
    internal_name: { type: 'string', required: true },
    retail_type: { type: 'string', required: false, description: 'Shopping center, retail park, high street' },
    city: { type: 'string', required: true },
    country: { type: 'string', required: true },
    asking_price: { type: 'number', required: true },
    net_yield: { type: 'number', required: false },
    noi: { type: 'number', required: false },
    total_area_sqm: { type: 'number', required: true },
    gla_sqm: { type: 'number', required: false, description: 'Gross Leasable Area' },
    year_built: { type: 'number', required: false },
    occupancy_rate: { type: 'number', required: false },
    wault_years: { type: 'number', required: false },
    anchor_tenants: { type: 'array', required: false },
    number_of_stores: { type: 'number', required: false },
    footfall_annual: { type: 'number', required: false, description: 'Annual visitor count' },
    property_highlights: { type: 'array', required: true },
  },
  prompt: 'Extract retail property data focusing on anchor tenants, footfall, catchment area, tenant mix, and retail performance metrics.',
};

// Healthcare/Clinics Playbook
export const healthcarePlaybook: ExtractionPlaybook = {
  name: 'Healthcare & Clinics',
  description: 'Medical facilities, clinics, healthcare centers',
  assetClass: 'healthcare',
  fields: {
    internal_name: { type: 'string', required: true },
    facility_type: { type: 'string', required: false, description: 'Clinic, medical center, hospital' },
    city: { type: 'string', required: true },
    country: { type: 'string', required: true },
    asking_price: { type: 'number', required: true },
    net_yield: { type: 'number', required: false },
    noi: { type: 'number', required: false },
    total_area_sqm: { type: 'number', required: true },
    number_of_beds: { type: 'number', required: false },
    number_of_treatment_rooms: { type: 'number', required: false },
    year_built: { type: 'number', required: false },
    occupancy_rate: { type: 'number', required: false },
    wault_years: { type: 'number', required: false },
    medical_licenses: { type: 'array', required: false },
    major_tenants: { type: 'array', required: false, description: 'Healthcare operators' },
    property_highlights: { type: 'array', required: true },
  },
  prompt: 'Extract healthcare facility data focusing on medical capabilities, regulatory compliance, tenant operators, and specialized infrastructure.',
};

// Hotel Playbook
export const hotelPlaybook: ExtractionPlaybook = {
  name: 'Hotel',
  description: 'Hotels, resorts, serviced apartments',
  assetClass: 'hotel',
  fields: {
    internal_name: { type: 'string', required: true },
    hotel_type: { type: 'string', required: false, description: 'Business, resort, boutique, serviced apartments' },
    star_rating: { type: 'number', required: false },
    brand: { type: 'string', required: false, description: 'Hotel brand/chain' },
    city: { type: 'string', required: true },
    country: { type: 'string', required: true },
    asking_price: { type: 'number', required: true },
    net_yield: { type: 'number', required: false },
    noi: { type: 'number', required: false },
    total_area_sqm: { type: 'number', required: true },
    number_of_rooms: { type: 'number', required: true },
    year_built: { type: 'number', required: false },
    occupancy_rate: { type: 'number', required: false, description: 'Average annual occupancy' },
    adr: { type: 'number', required: false, description: 'Average Daily Rate' },
    revpar: { type: 'number', required: false, description: 'Revenue Per Available Room' },
    f_b_facilities: { type: 'array', required: false, description: 'Food & Beverage facilities' },
    meeting_space_sqm: { type: 'number', required: false },
    property_highlights: { type: 'array', required: true },
  },
  prompt: 'Extract hotel data focusing on room count, performance metrics (occupancy, ADR, RevPAR), brand affiliation, and amenities.',
};

// Student Housing Playbook
export const studentHousingPlaybook: ExtractionPlaybook = {
  name: 'Student Housing',
  description: 'Student accommodation and purpose-built student housing',
  assetClass: 'student_housing',
  fields: {
    internal_name: { type: 'string', required: true },
    city: { type: 'string', required: true },
    country: { type: 'string', required: true },
    asking_price: { type: 'number', required: true },
    net_yield: { type: 'number', required: false },
    noi: { type: 'number', required: false },
    total_area_sqm: { type: 'number', required: true },
    number_of_beds: { type: 'number', required: true },
    number_of_units: { type: 'number', required: false },
    year_built: { type: 'number', required: false },
    occupancy_rate: { type: 'number', required: false },
    average_rent_per_bed: { type: 'number', required: false },
    room_types: { type: 'object', required: false, description: 'Studio, ensuite, shared, etc.' },
    nearby_universities: { type: 'array', required: false },
    distance_to_campus_km: { type: 'number', required: false },
    amenities: { type: 'array', required: false, description: 'Gym, study rooms, common areas' },
    property_highlights: { type: 'array', required: true },
  },
  prompt: 'Extract student housing data focusing on bed count, proximity to universities, room types, amenities, and occupancy patterns.',
};

// Senior Housing Playbook
export const seniorHousingPlaybook: ExtractionPlaybook = {
  name: 'Senior Housing',
  description: 'Senior living facilities, assisted living, care homes',
  assetClass: 'senior_housing',
  fields: {
    internal_name: { type: 'string', required: true },
    facility_type: { type: 'string', required: false, description: 'Independent living, assisted living, memory care' },
    city: { type: 'string', required: true },
    country: { type: 'string', required: true },
    asking_price: { type: 'number', required: true },
    net_yield: { type: 'number', required: false },
    noi: { type: 'number', required: false },
    total_area_sqm: { type: 'number', required: true },
    number_of_units: { type: 'number', required: true },
    number_of_beds: { type: 'number', required: false },
    year_built: { type: 'number', required: false },
    occupancy_rate: { type: 'number', required: false },
    care_levels: { type: 'array', required: false, description: 'Levels of care provided' },
    operator: { type: 'string', required: false, description: 'Facility operator name' },
    license_status: { type: 'string', required: false },
    property_highlights: { type: 'array', required: true },
  },
  prompt: 'Extract senior housing data focusing on care levels, operator quality, regulatory compliance, unit mix, and demographic trends.',
};

// Infrastructure Playbook
export const infrastructurePlaybook: ExtractionPlaybook = {
  name: 'Infrastructure',
  description: 'Infrastructure assets: utilities, transport, energy',
  assetClass: 'infrastructure',
  fields: {
    internal_name: { type: 'string', required: true },
    infrastructure_type: { type: 'string', required: true, description: 'Transport, energy, utilities, telecom' },
    city: { type: 'string', required: false },
    country: { type: 'string', required: true },
    asking_price: { type: 'number', required: true },
    net_yield: { type: 'number', required: false },
    target_irr: { type: 'number', required: false },
    noi: { type: 'number', required: false },
    concession_period_years: { type: 'number', required: false },
    year_built: { type: 'number', required: false },
    regulatory_framework: { type: 'string', required: false },
    revenue_model: { type: 'string', required: false, description: 'User fees, availability payments, etc.' },
    capacity: { type: 'string', required: false, description: 'Capacity metrics specific to asset type' },
    property_highlights: { type: 'array', required: true },
  },
  prompt: 'Extract infrastructure asset data focusing on concession terms, regulatory environment, revenue stability, and long-term contracts.',
};

// Logistics Playbook
export const logisticsPlaybook: ExtractionPlaybook = {
  name: 'Logistics',
  description: 'Warehouses, distribution centers, logistics facilities',
  assetClass: 'logistics',
  fields: {
    internal_name: { type: 'string', required: true },
    logistics_type: { type: 'string', required: false, description: 'Warehouse, distribution center, last-mile' },
    city: { type: 'string', required: true },
    country: { type: 'string', required: true },
    asking_price: { type: 'number', required: true },
    net_yield: { type: 'number', required: false },
    noi: { type: 'number', required: false },
    total_area_sqm: { type: 'number', required: true },
    warehouse_height_m: { type: 'number', required: false },
    year_built: { type: 'number', required: false },
    occupancy_rate: { type: 'number', required: false },
    wault_years: { type: 'number', required: false },
    loading_docks: { type: 'number', required: false },
    clear_height_m: { type: 'number', required: false },
    floor_loading_capacity: { type: 'number', required: false, description: 'tons per sqm' },
    ecommerce_suitable: { type: 'boolean', required: false },
    major_tenants: { type: 'array', required: false },
    property_highlights: { type: 'array', required: true },
  },
  prompt: 'Extract logistics facility data focusing on specifications (clear height, loading docks), tenant quality, location logistics, and e-commerce suitability.',
};

// Data Center Playbook
export const dataCenterPlaybook: ExtractionPlaybook = {
  name: 'Data Center',
  description: 'Data centers and colocation facilities',
  assetClass: 'data_center',
  fields: {
    internal_name: { type: 'string', required: true },
    tier_level: { type: 'string', required: false, description: 'Tier I, II, III, or IV' },
    city: { type: 'string', required: true },
    country: { type: 'string', required: true },
    asking_price: { type: 'number', required: true },
    net_yield: { type: 'number', required: false },
    noi: { type: 'number', required: false },
    total_area_sqm: { type: 'number', required: true },
    white_space_sqm: { type: 'number', required: false, description: 'Usable data center space' },
    it_capacity_mw: { type: 'number', required: false, description: 'IT load capacity in MW' },
    power_redundancy: { type: 'string', required: false, description: 'N, N+1, 2N' },
    cooling_system: { type: 'string', required: false },
    year_built: { type: 'number', required: false },
    occupancy_rate: { type: 'number', required: false },
    wault_years: { type: 'number', required: false },
    major_tenants: { type: 'array', required: false },
    certifications: { type: 'array', required: false, description: 'ISO, Uptime Institute, etc.' },
    property_highlights: { type: 'array', required: true },
  },
  prompt: 'Extract data center data focusing on tier level, power capacity, redundancy, cooling systems, certifications, and tenant mix.',
};

// Mixed-Use Playbook
export const mixedUsePlaybook: ExtractionPlaybook = {
  name: 'Mixed-Use',
  description: 'Mixed-use developments combining multiple asset types',
  assetClass: 'mixed_use',
  fields: {
    internal_name: { type: 'string', required: true },
    city: { type: 'string', required: true },
    country: { type: 'string', required: true },
    asking_price: { type: 'number', required: true },
    net_yield: { type: 'number', required: false },
    noi: { type: 'number', required: false },
    total_area_sqm: { type: 'number', required: true },
    year_built: { type: 'number', required: false },
    components: { type: 'object', required: true, description: 'Breakdown by use: office, retail, residential' },
    office_area_sqm: { type: 'number', required: false },
    retail_area_sqm: { type: 'number', required: false },
    residential_units: { type: 'number', required: false },
    occupancy_rate: { type: 'number', required: false },
    wault_years: { type: 'number', required: false },
    major_tenants: { type: 'array', required: false },
    property_highlights: { type: 'array', required: true },
  },
  prompt: 'Extract mixed-use development data focusing on component breakdown, synergies between uses, tenant diversification, and location benefits.',
};

// Playbook Registry
export const EXTRACTION_PLAYBOOKS: Record<string, ExtractionPlaybook> = {
  uhnwi_properties: uhnwiPropertiesPlaybook,
  office: officePlaybook,
  residential: residentialPlaybook,
  retail: retailPlaybook,
  healthcare: healthcarePlaybook,
  hotel: hotelPlaybook,
  student_housing: studentHousingPlaybook,
  senior_housing: seniorHousingPlaybook,
  infrastructure: infrastructurePlaybook,
  logistics: logisticsPlaybook,
  data_center: dataCenterPlaybook,
  mixed_use: mixedUsePlaybook,
};

export function getPlaybook(assetClass: string): ExtractionPlaybook | null {
  return EXTRACTION_PLAYBOOKS[assetClass] || null;
}

export function getAllPlaybooks(): ExtractionPlaybook[] {
  return Object.values(EXTRACTION_PLAYBOOKS);
}

/**
 * Get playbook with database overrides
 * Used by the extractor to get the most up-to-date version
 */
export async function getPlaybookWithOverrides(
  assetClass: string,
  supabase: any
): Promise<ExtractionPlaybook | null> {
  const basePlaybook = getPlaybook(assetClass);
  if (!basePlaybook) return null;

  try {
    // Check if there's a custom version in database
    const { data, error } = await supabase
      .from('extraction_playbooks')
      .select('prompt, fields')
      .eq('playbook_key', assetClass)
      .single();

    if (data && !error) {
      // Merge database overrides with base playbook
      return {
        ...basePlaybook,
        prompt: data.prompt || basePlaybook.prompt,
        fields: data.fields || basePlaybook.fields,
      };
    }
  } catch (error) {
    console.warn('Could not load playbook overrides from database:', error);
  }

  return basePlaybook;
}

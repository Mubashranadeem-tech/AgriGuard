export interface UserPublic {
  id: string;
  full_name: string;
  email: string;
  role: "farmer" | "admin";
  location: string;
  farm_name?: string | null;
  is_active: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: UserPublic;
}

export interface PestKnowledge {
  id: string;
  slug: string;
  name: string;
  urdu_name?: string | null;
  scientific_name?: string | null;
  ip102_class_id?: number | null;
  model_supported: boolean;
  description: string;
  affected_crops: string[];
  symptoms: string[];
  potential_damage: string;
  prevention_methods: string[];
  protection_guidance: string[];
  urdu_summary?: string | null;
  sources: string[];
  updated_at?: string | null;
}

export interface ClassProbability {
  class_index: number;
  ip102_class_id: number;
  label: string;
  probability: number;
}

export interface ScanRecord {
  id: string;
  user_id: string;
  user_name?: string | null;
  image_url: string;
  crop_name?: string | null;
  notes?: string | null;
  predicted_index: number;
  ip102_class_id: number;
  predicted_label: string;
  confidence: number;
  is_uncertain: boolean;
  uncertainty_message?: string | null;
  probabilities: ClassProbability[];
  pest_info?: PestKnowledge | null;
  created_at: string;
}

export interface ModelInfo {
  loaded: boolean;
  architecture: string;
  framework: string;
  checkpoint_path: string;
  input_size: string;
  normalization: {
    mean: number[];
    std: number[];
  };
  num_classes: number;
  supported_ip102_ids: number[];
  class_mapping: Array<{
    output_index: number;
    ip102_class_id: number;
    name: string;
  }>;
  confidence_threshold: number;
  checkpoint_metadata: Record<string, unknown>;
  error?: string | null;
}

export interface DetectedPestContext {
  predicted_label: string;
  confidence?: number;
  ip102_class_id?: number;
  crop_name?: string | null;
  scan_id?: string;
}

export interface ChatSource {
  slug: string;
  name: string;
  sources: string[];
}

export interface ChatResponse {
  answer: string;
  language_used: "en" | "ur";
  mode: "groq_ai" | "rag_retrieval";
  model_used?: string | null;
  used_pest_context?: string | null;
  retrieved_records: ChatSource[];
}

export interface WeatherDay {
  date: string;
  temp_max_c?: number | null;
  temp_min_c?: number | null;
  precipitation_mm?: number | null;
  wind_max_kmh?: number | null;
  humidity_mean_pct?: number | null;
  weather_label: string;
}

export interface WeatherResponse {
  location_name: string;
  country?: string | null;
  latitude: number;
  longitude: number;
  current_temp_c?: number | null;
  current_humidity_pct?: number | null;
  current_wind_kmh?: number | null;
  current_precipitation_mm?: number | null;
  current_condition: string;
  daily_forecast: WeatherDay[];
  farming_notes: string[];
  disclaimer: string;
}

export interface JournalEntry {
  id: string;
  user_id: string;
  crop_name: string;
  field_name: string;
  planting_date: string;
  observation_date: string;
  notes: string;
  image_url?: string | null;
  linked_scan_id?: string | null;
  linked_scan_label?: string | null;
  created_at: string;
}

export interface ChartPoint {
  name: string;
  count: number;
}

export interface AdminOverview {
  total_users: number;
  total_scans: number;
  supported_categories_count: number;
  knowledge_records_count: number;
  recent_scans: ScanRecord[];
  insect_distribution: ChartPoint[];
  monthly_activity: ChartPoint[];
  crop_distribution: ChartPoint[];
}

macro_rules! json {
    ($($token:tt)+) => {
        ninjson::parse(stringify!($($token)+)).unwrap()
    };
}

mod advance {
    mod test_range_advance;
}

mod array {
    mod test_arrays_join;
    mod test_binary_search;
    mod test_check_flag_alignment;
    mod test_chunk;
    mod test_compact;
    mod test_compare_function_default;
    mod test_count_by;
    mod test_drop;
    mod test_drop_while;
    mod test_dual_pivot_quick_sort;
    mod test_first;
    mod test_generate_number_array;
    mod test_get_arrays_common;
    mod test_get_arrays_diff;
    mod test_group_by;
    mod test_insertion_sort;
    mod test_max_by;
    mod test_merge_sort;
    mod test_min_by;
    mod test_ordered_unique;
    mod test_partition;
    mod test_pop;
    mod test_quick_sort;
    mod test_random_select;
    mod test_range;
    mod test_shuffle;
    mod test_shuffle_2d_array;
    mod test_sliding;
    mod test_sort_by;
    mod test_sum;
    mod test_take_while;
    mod test_tim_sort;
    mod test_ultra_number_sort;
    mod test_uniq_by;
    mod test_unique;
    mod test_unzip;
    mod test_zip;
    mod test_zip_longest;
    mod sorting_helpers {
        mod test_apply_insertion_sort_if_needed;
        mod test_insertion_sort_range;
        mod test_range_validator;
    }
}

mod async_util {
    mod test_debounce_async;
    mod test_defer;
    mod test_map_series;
    mod test_memoize_async;
    mod test_p_settled;
    mod test_parallel;
    mod test_retry;
    mod test_sleep;
    mod test_throttle_async;
    mod test_timeout;
    mod test_wait_for;
}

mod color;
mod consts;
mod date;

mod crypto {
    mod test_decode_base32;
    mod test_decode_base32_to_string;
    mod test_decode_base58;
    mod test_decode_base58_parity;
    mod test_decode_base58_to_string;
    mod test_decode_hex;
    mod test_encode_base32;
    mod test_encode_base32_parity;
    mod test_encode_base58;
    mod test_encode_base58_parity;
    mod test_encode_hex;
}

mod data_structure {
    mod test_deque;
    mod test_lru_cache;
    mod test_lru_cache_order;
    mod test_priority_queue;
    mod test_priority_queue_dequeue;
    mod test_ttl_cache;
    mod test_ttl_cache_eviction;
}

mod error {
    mod test_error_function;
    mod test_flat_map_result;
    mod test_map_error;
    mod test_map_result;
    mod test_match_result;
    mod test_retry;
    mod test_safe_execute;
    mod test_success_function;
    mod test_unwrap_or;
}

mod function {
    mod test_curry;
    mod test_debounce;
    mod test_memoize;
    mod test_once;
    mod test_throttle;
}

mod integration;

mod iterator;

mod ip {
    mod test_cidr_to_long;
    mod test_cidr_to_subnet_mask;
    mod test_get_ip_class;
    mod test_get_ip_class_parity;
    mod test_get_network_address;
    mod test_ip_to_binary_string;
    mod test_ip_to_long;
    mod test_is_in_range;
    mod test_is_private_ip;
    mod test_is_valid_ip;
    mod test_long_to_ip;
    mod test_parse_cidr;
    mod test_subnet_mask_to_cidr;
}

mod map;

mod math {
    mod test_addition;
    mod test_addition_parity;
    mod test_average;
    mod test_bitwise;
    mod test_clamp;
    mod test_correlation_coefficient;
    mod test_deg_to_rad;
    mod test_deviation_value;
    mod test_division;
    mod test_division_parity;
    mod test_factorial;
    mod test_factorize;
    mod test_factorize_parity;
    mod test_flexible_number_conversion;
    mod test_flexible_number_conversion_parity;
    mod test_gcd;
    mod test_get_decimal_length;
    mod test_get_decimal_length_parity;
    mod test_in_range;
    mod test_inverse_lerp;
    mod test_is_prime;
    mod test_lcm;
    mod test_lcm_parity;
    mod test_lerp;
    mod test_linear_congruential_generator;
    mod test_map_range;
    mod test_math_converter;
    mod test_math_separator;
    mod test_max;
    mod test_max_parity;
    mod test_median;
    mod test_min;
    mod test_min_parity;
    mod test_mode;
    mod test_multiples;
    mod test_multiplication;
    mod test_multiplication_parity;
    mod test_ncr;
    mod test_ncr_parity;
    mod test_nhr;
    mod test_npr;
    mod test_npr_parity;
    mod test_percentile;
    mod test_prime_factorization;
    mod test_quantile;
    mod test_quotient;
    mod test_rad_to_deg;
    mod test_random;
    mod test_reduce;
    mod test_repeated_trial;
    mod test_round_of;
    mod test_round_of_parity;
    mod test_softmax;
    mod test_solve_equation;
    mod test_standard_deviation;
    mod test_standard_deviation_parity;
    mod test_subtract;
    mod test_subtract_parity;
    mod test_sum_precise;
    mod test_to_base_n;
    mod test_to_base_n_parity;
    mod test_to_celsius;
    mod test_to_celsius_parity;
    mod test_to_kelvin;
    mod test_to_kelvin_parity;
    mod test_uuidv7;
    mod test_uuidv7_parity;
    mod test_value_swap;
    mod test_variance;
    mod test_xoshiro256;
    mod calculator {
        mod test_calculator;
        mod test_calculator_initialization;
        mod test_convert_currency;
        mod test_core;
        mod test_core_parity;
        mod test_literal_expression;
    }
}

mod number;

mod random {
    mod test_random_boolean;
    mod test_random_choice;
    mod test_random_float;
    mod test_random_int;
    mod test_random_uuid;
    mod test_seeded_random;
    mod test_weighted_choice;
    mod test_weighted_choice_at;
}

mod simple {
    mod test_birthday_simple;
    mod test_day_of_week_simple;
    mod test_deviation_value_simple;
    mod test_now_simple;
    mod test_quick_sort_simple;
}

mod string;

mod types {
    mod test_array_type;
    mod test_clock_type;
}

mod time {
    mod test_convert_time;
    mod test_format_duration;
    mod test_normalize_time_unit;
}

mod tool {
    mod test_create_pipeline;
    mod test_escape_regexp;
    mod test_parse_json;
    mod test_pipe;
    mod test_unwrap;
}

mod ua {
    mod test_extract_browser_from_user_agent;
    mod test_extract_browser_from_user_agent_parity;
    mod test_extract_device_from_user_agent;
    mod test_extract_device_from_user_agent_parity;
    mod test_extract_os_from_user_agent;
    mod test_extract_os_from_user_agent_parity;
    mod test_parse_user_agent;
}

mod unit_module {
    mod test_unit_converter;
}

mod url {
    mod test_build_url;
    mod test_build_url_parity;
    mod test_is_absolute_url;
    mod test_is_absolute_url_parity;
    mod test_join_path;
    mod test_parse_query_string;
    mod test_parse_query_string_parity;
    mod test_stringify_query;
}

mod predicate {
    mod test_every;
    mod test_is_not_nullish;
    mod test_is_nullish;
    mod test_matches;
    mod test_not;
    mod test_some;
}

mod object {
    mod test_deep_clone;
    mod test_flatten_object;
    mod test_get;
    mod test_get_objects_common;
    mod test_get_objects_diff;
    mod test_has;
    mod test_invert;
    mod test_is_empty;
    mod test_is_plain_object;
    mod test_key_by;
    mod test_map_keys;
    mod test_map_values;
    mod test_merge;
    mod test_merge_deep;
    mod test_omit;
    mod test_omit_by;
    mod test_omit_deep;
    mod test_path_segments;
    mod test_pick;
    mod test_pick_by;
    mod test_pick_deep;
    mod test_remove_prototype;
    mod test_remove_prototype_deep;
    mod test_remove_prototype_map;
    mod test_remove_prototype_map_deep;
    mod test_set;
    mod test_unflatten_object;
    mod test_unset;
    mod test_update;
    mod test_value;
}

mod validate;

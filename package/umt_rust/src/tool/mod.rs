//! Tool module providing utility functions for functional programming patterns.
//!
//! This module contains:
//! - `create_pipeline` - A functional pipeline for chaining transformations
//! - `parse_json` - JSON parsing utilities
//! - `pipe` - A fluent pipeline builder with rich transformation methods
//! - `unwrap` - Utilities for unwrapping optional values

pub mod create_pipeline;
pub use create_pipeline::*;

pub mod escape_regexp;
pub use escape_regexp::*;

mod json_deserializer;

pub mod parse_json;
pub use parse_json::*;

pub mod pipe;
pub use pipe::*;

pub mod unwrap;
pub use unwrap::*;

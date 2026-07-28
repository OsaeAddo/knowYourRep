from prometheus_client import Counter, Histogram, Gauge

HTTP_REQUESTS_TOTAL = Counter(
    "knowyourrep_http_requests_total",
    "Total HTTP requests",
    ["method", "endpoint", "status_code"],
)

HTTP_REQUEST_DURATION = Histogram(
    "knowyourrep_http_request_duration_seconds",
    "HTTP request duration",
    ["method", "endpoint", "status_code"],
    buckets=[0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0],
)

CACHE_HITS_TOTAL = Counter(
    "knowyourrep_cache_hits_total", "Total cache hits", ["cache_name"]
)

CACHE_MISSES_TOTAL = Counter(
    "knowyourrep_cache_misses_total", "Total cache misses", ["cache_name"]
)

APP_INFO = Gauge("knowyourrep_app_info", "App info", ["version"])
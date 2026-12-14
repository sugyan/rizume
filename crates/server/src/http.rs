//! atrium's HTTP client trait on the Workers fetch API, for the requests that
//! Bluesky login makes: handle and DID resolution, OAuth metadata, and the
//! authorization server's PAR and token endpoints.

use atrium_xrpc::HttpClient;
use atrium_xrpc::http::{Request, Response};
use worker::{Fetch, Headers, Method, RequestInit};

/// Error type that atrium's `HttpClient` returns.
type BoxError = Box<dyn std::error::Error + Send + Sync + 'static>;

/// Sends atrium's requests with `fetch`.
///
/// atrium requires its HTTP client to be `Send + Sync`, even on wasm32. This
/// type holds nothing, so it is; the futures it returns hold JavaScript
/// values and are not `Send`, which atrium allows on wasm32.
#[derive(Clone, Copy, Debug, Default)]
pub struct WorkerHttpClient;

impl HttpClient for WorkerHttpClient {
    async fn send_http(&self, request: Request<Vec<u8>>) -> Result<Response<Vec<u8>>, BoxError> {
        // worker's errors hold JavaScript values, which aren't `Send`, so
        // they become text before they reach atrium.
        send(request).await.map_err(|e| e.to_string().into())
    }
}

async fn send(request: Request<Vec<u8>>) -> worker::Result<Response<Vec<u8>>> {
    let (parts, body) = request.into_parts();
    let headers = Headers::new();
    for (name, value) in &parts.headers {
        let value = value
            .to_str()
            .map_err(|_| worker::Error::RustError(format!("header {name} is not text")))?;
        headers.append(name.as_str(), value)?;
    }
    let mut init = RequestInit::new();
    init.with_method(Method::from(parts.method.as_str().to_string()))
        .with_headers(headers);
    if !body.is_empty() {
        init.with_body(Some(js_sys::Uint8Array::from(body.as_slice()).into()));
    }
    let request = worker::Request::new_with_init(&parts.uri.to_string(), &init)?;
    let mut response = Fetch::Request(request).send().await?;

    let mut builder = Response::builder().status(response.status_code());
    for (name, value) in response.headers().entries() {
        builder = builder.header(name, value);
    }
    let body = response.bytes().await?;
    builder
        .body(body)
        .map_err(|e| worker::Error::RustError(e.to_string()))
}

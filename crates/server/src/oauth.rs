//! Bluesky login (docs/design.md, section 4.3), with atrium-oauth: the
//! client's metadata and keys, and the endpoints that send a player to their
//! account's server and take them back.
//!
//! The Worker is a confidential client with `private_key_jwt`. With
//! `OAUTH_CLIENT_MODE=loopback`, `wrangler dev` is a public loopback client
//! instead, since Bluesky accepts a confidential client only at a public
//! https `client_id`.
//!
//! Login asks for the `atproto` scope only, which tells the site who the
//! player is and nothing more. The tokens it gets are dropped at the end of
//! the callback (section 4.5).

use crate::http::WorkerHttpClient;
use crate::login::{Failure, Pending, Site, failed, finish, query_param, redirect};
use crate::session::Visitor;
use crate::small_text;
use crate::state_store::D1StateStore;
use crate::users::{ATPROTO, Identity};
use atrium_api::agent::SessionManager;
use atrium_api::types::string::{Did, Handle};
use atrium_common::resolver::Resolver;
use atrium_common::store::Store;
use atrium_identity::did::{CommonDidResolver, CommonDidResolverConfig, DEFAULT_PLC_DIRECTORY_URL};
use atrium_identity::handle::{
    AtprotoHandleResolver, AtprotoHandleResolverConfig, DohDnsTxtResolver, DohDnsTxtResolverConfig,
};
use atrium_oauth::store::session::MemorySessionStore;
use atrium_oauth::{
    AtprotoClientMetadata, AtprotoLocalhostClientMetadata, AuthMethod, AuthorizeOptions,
    CallbackOptions, CallbackParams, GrantType, KnownScope, OAuthClient, OAuthClientConfig,
    OAuthResolverConfig, Scope,
};
use daily_core::login::input;
use serde::Deserialize;
use std::sync::Arc;
use worker::{Env, Request, Response, Result, Url, console_warn};

/// The site's name, as authorization servers show it.
const CLIENT_NAME: &str = "Rizume";

/// The DNS-over-HTTPS service that resolves handles set by a DNS record.
const DOH_URL: &str = "https://cloudflare-dns.com/dns-query";

type DidResolver = CommonDidResolver<WorkerHttpClient>;
type HandleResolver = AtprotoHandleResolver<DohDnsTxtResolver<WorkerHttpClient>, WorkerHttpClient>;
type Client =
    OAuthClient<D1StateStore, MemorySessionStore, DidResolver, HandleResolver, WorkerHttpClient>;

/// How the Worker presents itself to authorization servers, from the
/// `PUBLIC_URL` and `OAUTH_CLIENT_MODE` vars (docs/design.md, section 9).
struct Config {
    site: Site,
    /// `OAUTH_CLIENT_MODE=loopback`: a public loopback client for local
    /// development, with no keys.
    loopback: bool,
}

impl Config {
    fn from_env(env: &Env) -> Result<Self> {
        let loopback = match env.var("OAUTH_CLIENT_MODE")?.to_string().as_str() {
            "confidential" => false,
            "loopback" => true,
            mode => {
                return Err(worker::Error::RustError(format!(
                    "OAUTH_CLIENT_MODE must be confidential or loopback, not {mode:?}"
                )));
            }
        };
        Ok(Self {
            site: Site::from_env(env)?,
            loopback,
        })
    }
}

/// The OAuth client for a request that arrived at `now_ms`. Building one
/// parses the private key; it is cheap, and a Worker keeps nothing between
/// requests anyway.
fn client(env: &Env, config: &Config, now_ms: i64) -> Result<Client> {
    let http = Arc::new(WorkerHttpClient);
    let resolver = OAuthResolverConfig {
        did_resolver: did_resolver(&http),
        handle_resolver: handle_resolver(&http),
        authorization_server_metadata: Default::default(),
        protected_resource_metadata: Default::default(),
    };
    let state_store = D1StateStore::new(env.d1("DB")?, now_ms);
    // Tokens live in memory for the one request that receives them, then
    // they are dropped: the site keeps no Bluesky credentials.
    let session_store = MemorySessionStore::default();
    let redirect_uri = config.site.url("/oauth/callback");
    let scopes = vec![Scope::Known(KnownScope::Atproto)];
    let client = if config.loopback {
        OAuthClient::new(OAuthClientConfig {
            client_metadata: AtprotoLocalhostClientMetadata {
                redirect_uris: Some(vec![redirect_uri]),
                scopes: Some(scopes),
            },
            keys: None,
            state_store,
            session_store,
            resolver,
            http_client: WorkerHttpClient,
        })
    } else {
        let key = serde_json::from_str(&env.secret("OAUTH_PRIVATE_JWK")?.to_string())
            .map_err(|e| worker::Error::RustError(format!("OAUTH_PRIVATE_JWK: {e}")))?;
        OAuthClient::new(OAuthClientConfig {
            client_metadata: AtprotoClientMetadata {
                client_id: config.site.url("/oauth/client-metadata.json"),
                client_uri: Some(config.site.origin.clone()),
                redirect_uris: vec![redirect_uri],
                token_endpoint_auth_method: AuthMethod::PrivateKeyJwt,
                grant_types: vec![GrantType::AuthorizationCode, GrantType::RefreshToken],
                scopes,
                jwks_uri: Some(config.site.url("/oauth/jwks.json")),
                token_endpoint_auth_signing_alg: Some(String::from("ES256")),
            },
            keys: Some(vec![key]),
            state_store,
            session_store,
            resolver,
            http_client: WorkerHttpClient,
        })
    };
    client.map_err(|e| worker::Error::RustError(format!("OAuth client: {e}")))
}

fn did_resolver(http: &Arc<WorkerHttpClient>) -> DidResolver {
    CommonDidResolver::new(CommonDidResolverConfig {
        plc_directory_url: DEFAULT_PLC_DIRECTORY_URL.to_string(),
        http_client: Arc::clone(http),
    })
}

fn handle_resolver(http: &Arc<WorkerHttpClient>) -> HandleResolver {
    AtprotoHandleResolver::new(AtprotoHandleResolverConfig {
        dns_txt_resolver: DohDnsTxtResolver::new(DohDnsTxtResolverConfig {
            service_url: DOH_URL.to_string(),
            http_client: Arc::clone(http),
        }),
        http_client: Arc::clone(http),
    })
}

/// `GET /oauth/client-metadata.json`: the client metadata document, whose
/// URL is the client id.
pub fn client_metadata(env: &Env, now_ms: i64) -> Result<Response> {
    let config = Config::from_env(env)?;
    let client = client(env, &config, now_ms)?;
    let mut metadata = serde_json::to_value(&client.client_metadata)?;
    // atrium's metadata has no field for these yet. The authorization server
    // shows them when it asks the player to allow the login.
    metadata["client_name"] = CLIENT_NAME.into();
    metadata["tos_uri"] = config.site.url("/terms").into();
    metadata["policy_uri"] = config.site.url("/privacy").into();
    Response::from_json(&metadata)
}

/// `GET /oauth/jwks.json`: the public key that the client's assertions are
/// signed with.
pub fn jwks(env: &Env, now_ms: i64) -> Result<Response> {
    let config = Config::from_env(env)?;
    Response::from_json(&client(env, &config, now_ms)?.jwks())
}

/// `GET /oauth/login?handle=…&returnTo=…`: sends the player to their
/// account's authorization server. Without a handle, login starts at
/// Bluesky's entryway, which asks for the account.
pub async fn login(req: &Request, env: &Env, visitor: &Visitor, now_ms: i64) -> Result<Response> {
    let url = req.url()?;
    let handle = query_param(&url, "handle");
    start(env, Pending::login(visitor, &url), handle, now_ms).await
}

/// The form that [`link`] takes.
#[derive(Deserialize)]
struct LinkForm {
    handle: Option<String>,
}

/// `POST /oauth/link`, with `handle` in a form: does what [`login`] does, to
/// add the account to the visitor's user (section 4.4). A page elsewhere must
/// not be able to start this, since it could add an account of its own. So it
/// is a POST, which only the site's pages can send.
pub async fn link(
    req: &mut Request,
    env: &Env,
    visitor: &Visitor,
    now_ms: i64,
) -> Result<Response> {
    let form = small_text(req).await?.unwrap_or_default();
    let handle = serde_html_form::from_str(&form)
        .ok()
        .and_then(|form: LinkForm| form.handle);
    let response = start(env, Pending::link(visitor), handle, now_ms).await?;
    // The browser has to go on with a GET.
    Ok(response.with_status(303))
}

/// Sends the player to the authorization server of the account that `handle`
/// names, to log in there.
async fn start(
    env: &Env,
    pending: Pending,
    handle: Option<String>,
    now_ms: i64,
) -> Result<Response> {
    let config = Config::from_env(env)?;
    let options = AuthorizeOptions {
        state: Some(serde_json::to_string(&pending)?),
        ..Default::default()
    };
    let client = client(env, &config, now_ms)?;
    match client.authorize(input(handle.as_deref()), options).await {
        Ok(authorization_url) => redirect(&Url::parse(&authorization_url)?),
        Err(e) => {
            console_warn!("login: {e}");
            // Resolving what the player typed failed. Without a handle,
            // login went to the entryway, which has no handle to blame.
            let typed = handle
                .as_deref()
                .is_some_and(|handle| !handle.trim().is_empty());
            let failure = match e {
                atrium_oauth::Error::Identity(_) if typed => Failure::Handle,
                _ => Failure::Failed,
            };
            failed(&config.site, Some(&pending), failure, handle.as_deref())
        }
    }
}

/// The authorization server's answer when the player declined or the
/// request failed: `error` instead of `code`.
#[derive(Deserialize)]
struct ErrorResponse {
    error: String,
    state: Option<String>,
}

/// `GET /oauth/callback`: finishes the login, links the account to the
/// browser's user (section 4.4) and sends the browser back where it was.
pub async fn callback(
    req: &Request,
    env: &Env,
    visitor: &mut Visitor,
    now_ms: i64,
) -> Result<Response> {
    let config = Config::from_env(env)?;
    let site = &config.site;
    let url = req.url()?;
    let query = url.query().unwrap_or_default();

    if let Ok(response) = serde_html_form::from_str::<ErrorResponse>(query) {
        // atrium only reads the state on success, so drop it here.
        let pending = match response.state {
            Some(key) => forget_state(env, &key, now_ms).await?,
            None => None,
        };
        let failure = if response.error == "access_denied" {
            Failure::Cancelled
        } else {
            console_warn!("callback: {}", response.error);
            Failure::Failed
        };
        return failed(site, pending.as_ref(), failure, None);
    }
    let Ok(params) = serde_html_form::from_str::<CallbackParams>(query) else {
        return failed(site, None, Failure::Failed, None);
    };

    let client = client(env, &config, now_ms)?;
    // Login uses the client's only redirect URI, which the default options
    // send in the token request too.
    let (session, state) = match client.callback(params, CallbackOptions::default()).await {
        Ok(result) => result,
        Err(e) => {
            console_warn!("callback: {e}");
            return failed(site, None, Failure::Failed, None);
        }
    };
    let Some(pending) = state.and_then(|state| serde_json::from_str::<Pending>(&state).ok()) else {
        return failed(site, None, Failure::Failed, None);
    };
    if !pending.is_from(visitor) {
        console_warn!("callback: the login started in another browser");
        return failed(site, Some(&pending), Failure::Failed, None);
    }
    let Some(did) = session.did().await else {
        return failed(site, Some(&pending), Failure::Failed, None);
    };
    // The tokens aren't needed any more (section 4.5). They were only ever
    // in memory, and go with the session.
    drop(session);

    let identity = Identity {
        provider: ATPROTO.to_string(),
        subject: did.to_string(),
        handle: verified_handle(&did).await.map(String::from),
    };
    finish(&env.d1("DB")?, site, &pending, visitor, &identity, now_ms).await
}

/// Drops a login's state when the login won't finish, and returns what it
/// remembered of the login.
async fn forget_state(env: &Env, key: &str, now_ms: i64) -> Result<Option<Pending>> {
    let store = D1StateStore::new(env.d1("DB")?, now_ms);
    let key = key.to_string();
    let data = store
        .get(&key)
        .await
        .map_err(|e| worker::Error::RustError(e.to_string()))?;
    store
        .del(&key)
        .await
        .map_err(|e| worker::Error::RustError(e.to_string()))?;
    Ok(data
        .and_then(|data| data.app_state)
        .and_then(|state| serde_json::from_str(&state).ok()))
}

/// The handle that `did` names in its DID document, if the handle leads back
/// to the DID. Anyone can name any handle in their own document, so a handle
/// that doesn't is not used.
async fn verified_handle(did: &Did) -> Option<Handle> {
    let http = Arc::new(WorkerHttpClient);
    let document = did_resolver(&http).resolve(did).await.ok()?;
    // The first `at://` entry is the handle (atproto's DID specification).
    let handle: Handle = document
        .also_known_as?
        .iter()
        .find_map(|uri| uri.strip_prefix("at://"))?
        .to_lowercase()
        .parse()
        .ok()?;
    let resolved = handle_resolver(&http).resolve(&handle).await.ok()?;
    (resolved == *did).then_some(handle)
}

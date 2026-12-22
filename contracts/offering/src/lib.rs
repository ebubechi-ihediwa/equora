#![no_std]
//! Equora primary offering. One instance per offering.
//! `subscribe` atomically (1) pulls DUSD from the investor to the issuer treasury at a fixed price and
//! (2) mints equity tokens to the investor. The equity token enforces investor eligibility on-chain.
//! Over-allocation is impossible: `sold + shares <= total_shares` is checked in the same transaction.

use soroban_sdk::{contract, contracterror, contractimpl, contracttype, panic_with_error, token, vec, Address, Env, IntoVal, Symbol};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    InvalidAmount = 3,
    NotOpen = 4,
    SoldOut = 5,
    BelowMinimum = 6,
    AboveMaximum = 7,
}

#[contracttype]
#[derive(Clone)]
pub struct Config {
    pub admin: Address,
    pub equity_token: Address,
    pub payment_token: Address,
    pub treasury: Address,
    pub price_per_share: i128, // payment-token base units per whole share
    pub total_shares: i128,
    pub min_shares: i128,
    pub max_shares_per_investor: i128,
}

#[contracttype]
enum Key {
    Config,
    Sold,
    Open,
    Bought(Address),
}

fn cfg(e: &Env) -> Config {
    e.storage().instance().get(&Key::Config).unwrap_or_else(|| panic_with_error!(e, Error::NotInitialized))
}
fn sold(e: &Env) -> i128 { e.storage().instance().get(&Key::Sold).unwrap_or(0) }

#[contract]
pub struct Offering;

#[contractimpl]
impl Offering {
    pub fn initialize(e: Env, config: Config) {
        if e.storage().instance().has(&Key::Config) {
            panic_with_error!(&e, Error::AlreadyInitialized);
        }
        if config.price_per_share <= 0 || config.total_shares <= 0 || config.min_shares <= 0
            || config.max_shares_per_investor < config.min_shares || config.max_shares_per_investor > config.total_shares {
            panic_with_error!(&e, Error::InvalidAmount);
        }
        e.storage().instance().set(&Key::Config, &config);
        e.storage().instance().set(&Key::Sold, &0i128);
        e.storage().instance().set(&Key::Open, &false);
    }

    pub fn config(e: Env) -> Config { cfg(&e) }
    pub fn sold(e: Env) -> i128 { sold(&e) }
    pub fn remaining(e: Env) -> i128 { cfg(&e).total_shares - sold(&e) }
    pub fn is_open(e: Env) -> bool { e.storage().instance().get(&Key::Open).unwrap_or(false) }
    pub fn bought(e: Env, who: Address) -> i128 { e.storage().persistent().get(&Key::Bought(who)).unwrap_or(0) }

    /// Issuer/admin opens or closes the subscription window.
    pub fn set_open(e: Env, open: bool) {
        cfg(&e).admin.require_auth();
        e.storage().instance().set(&Key::Open, &open);
    }

    /// Investor subscribes for `shares` whole shares. Returns total cost in payment-token base units.
    pub fn subscribe(e: Env, investor: Address, shares: i128) -> i128 {
        investor.require_auth();
        let c = cfg(&e);
        if !Self::is_open(e.clone()) { panic_with_error!(&e, Error::NotOpen); }
        if shares <= 0 { panic_with_error!(&e, Error::InvalidAmount); }
        if shares < c.min_shares { panic_with_error!(&e, Error::BelowMinimum); }
        let s = sold(&e);
        if s + shares > c.total_shares { panic_with_error!(&e, Error::SoldOut); }
        let prior = Self::bought(e.clone(), investor.clone());
        if prior + shares > c.max_shares_per_investor { panic_with_error!(&e, Error::AboveMaximum); }
        let cost = shares.checked_mul(c.price_per_share).unwrap_or_else(|| panic_with_error!(&e, Error::InvalidAmount));

        // State first, then external calls (reverts atomically on any failure).
        e.storage().instance().set(&Key::Sold, &(s + shares));
        let bk = Key::Bought(investor.clone());
        e.storage().persistent().set(&bk, &(prior + shares));
        e.storage().persistent().extend_ttl(&bk, 17_280 * 30, 17_280 * 60);

        token::TokenClient::new(&e, &c.payment_token).transfer(&investor, &c.treasury, &cost);
        let me = e.current_contract_address();
        e.invoke_contract::<()>(
            &c.equity_token,
            &Symbol::new(&e, "mint"),
            vec![&e, me.into_val(&e), investor.clone().into_val(&e), shares.into_val(&e)],
        );
        e.events().publish((soroban_sdk::symbol_short!("subscribe"), investor), (shares, cost));
        cost
    }
}

#[cfg(test)]
mod test;

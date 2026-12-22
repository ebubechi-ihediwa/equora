#![no_std]
//! Equora token (SEP-41) used twice:
//!  * **Equity token** — `restricted = true`: only allow-listed (eligible) addresses may hold or move it.
//!    Only addresses registered as *minters* (the Offering contract) can issue; no one can mint arbitrary supply.
//!  * **DUSD demo payment asset** — `restricted = false`: admin-mintable demo funds. NOT USDC, no real value.
//! Amounts are i128 in base units (equity: 0 decimals; DUSD: 7).

use soroban_sdk::{contract, contracterror, contractimpl, contracttype, panic_with_error, Address, Env, String};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    InvalidAmount = 3,
    InsufficientBalance = 4,
    InsufficientAllowance = 5,
    NotEligible = 6,
    Paused = 7,
    NotMinter = 8,
    AllowanceExpired = 9,
}

#[contracttype]
enum Key {
    Admin,
    Meta,
    Paused,
    Minter(Address),
    Eligible(Address),
    Balance(Address),
    Allowance(Address, Address),
}

#[contracttype]
#[derive(Clone)]
struct Meta {
    name: String,
    symbol: String,
    decimals: u32,
    restricted: bool,
}

#[contracttype]
#[derive(Clone)]
struct AllowanceValue {
    amount: i128,
    expiration_ledger: u32,
}

// ~30 days of ledgers (5s) — refreshed on every write.
const TTL_THRESHOLD: u32 = 17_280 * 30;
const TTL_EXTEND: u32 = 17_280 * 60;

fn meta(e: &Env) -> Meta {
    e.storage().instance().get(&Key::Meta).unwrap_or_else(|| panic_with_error!(e, Error::NotInitialized))
}
fn admin(e: &Env) -> Address {
    e.storage().instance().get(&Key::Admin).unwrap_or_else(|| panic_with_error!(e, Error::NotInitialized))
}
fn bump_instance(e: &Env) {
    e.storage().instance().extend_ttl(TTL_THRESHOLD, TTL_EXTEND);
}
fn read_balance(e: &Env, a: &Address) -> i128 {
    e.storage().persistent().get(&Key::Balance(a.clone())).unwrap_or(0)
}
fn write_balance(e: &Env, a: &Address, v: i128) {
    let k = Key::Balance(a.clone());
    e.storage().persistent().set(&k, &v);
    e.storage().persistent().extend_ttl(&k, TTL_THRESHOLD, TTL_EXTEND);
}
fn is_eligible(e: &Env, a: &Address) -> bool {
    e.storage().persistent().get(&Key::Eligible(a.clone())).unwrap_or(false)
}
fn check_not_paused(e: &Env) {
    if e.storage().instance().get::<_, bool>(&Key::Paused).unwrap_or(false) {
        panic_with_error!(e, Error::Paused);
    }
}
fn check_amount(e: &Env, amount: i128) {
    if amount < 0 {
        panic_with_error!(e, Error::InvalidAmount);
    }
}
/// On-chain eligibility enforcement (Architecture §7.5): the contract itself rejects ineligible parties.
fn check_eligible(e: &Env, a: &Address) {
    if meta(e).restricted && !is_eligible(e, a) {
        panic_with_error!(e, Error::NotEligible);
    }
}
fn move_balance(e: &Env, from: &Address, to: &Address, amount: i128) {
    check_not_paused(e);
    check_amount(e, amount);
    check_eligible(e, from);
    check_eligible(e, to);
    let fb = read_balance(e, from);
    if fb < amount {
        panic_with_error!(e, Error::InsufficientBalance);
    }
    write_balance(e, from, fb - amount);
    write_balance(e, to, read_balance(e, to) + amount);
}
fn spend_allowance(e: &Env, from: &Address, spender: &Address, amount: i128) {
    let k = Key::Allowance(from.clone(), spender.clone());
    let a: AllowanceValue = e.storage().temporary().get(&k).unwrap_or(AllowanceValue { amount: 0, expiration_ledger: 0 });
    if a.amount > 0 && a.expiration_ledger < e.ledger().sequence() {
        panic_with_error!(e, Error::AllowanceExpired);
    }
    if a.amount < amount {
        panic_with_error!(e, Error::InsufficientAllowance);
    }
    e.storage().temporary().set(&k, &AllowanceValue { amount: a.amount - amount, expiration_ledger: a.expiration_ledger });
}

#[contract]
pub struct EquoraToken;

#[contractimpl]
impl EquoraToken {
    pub fn initialize(e: Env, admin: Address, name: String, symbol: String, decimals: u32, restricted: bool) {
        if e.storage().instance().has(&Key::Admin) {
            panic_with_error!(&e, Error::AlreadyInitialized);
        }
        e.storage().instance().set(&Key::Admin, &admin);
        e.storage().instance().set(&Key::Meta, &Meta { name, symbol, decimals, restricted });
        bump_instance(&e);
    }

    // ── administration (narrowly scoped, all require the admin's auth) ──
    pub fn admin(e: Env) -> Address { admin(&e) }
    pub fn set_admin(e: Env, new_admin: Address) {
        admin(&e).require_auth();
        e.storage().instance().set(&Key::Admin, &new_admin);
        bump_instance(&e);
    }
    pub fn set_minter(e: Env, minter: Address, allowed: bool) {
        admin(&e).require_auth();
        let k = Key::Minter(minter);
        if allowed { e.storage().persistent().set(&k, &true); e.storage().persistent().extend_ttl(&k, TTL_THRESHOLD, TTL_EXTEND); } else { e.storage().persistent().remove(&k); }
    }
    pub fn is_minter(e: Env, a: Address) -> bool { e.storage().persistent().get(&Key::Minter(a)).unwrap_or(false) }
    pub fn set_eligible(e: Env, who: Address, eligible: bool) {
        admin(&e).require_auth();
        let k = Key::Eligible(who);
        if eligible { e.storage().persistent().set(&k, &true); e.storage().persistent().extend_ttl(&k, TTL_THRESHOLD, TTL_EXTEND); } else { e.storage().persistent().remove(&k); }
    }
    pub fn is_eligible(e: Env, who: Address) -> bool { is_eligible(&e, &who) }
    pub fn set_paused(e: Env, paused: bool) {
        admin(&e).require_auth();
        e.storage().instance().set(&Key::Paused, &paused);
        bump_instance(&e);
    }
    pub fn paused(e: Env) -> bool { e.storage().instance().get(&Key::Paused).unwrap_or(false) }
    pub fn restricted(e: Env) -> bool { meta(&e).restricted }

    /// Issue new tokens. Only registered minters (the Offering contract) — or the admin for the unrestricted demo asset.
    pub fn mint(e: Env, minter: Address, to: Address, amount: i128) {
        minter.require_auth();
        let m = meta(&e);
        let allowed = Self::is_minter(e.clone(), minter.clone()) || (!m.restricted && minter == admin(&e));
        if !allowed {
            panic_with_error!(&e, Error::NotMinter);
        }
        if amount <= 0 {
            panic_with_error!(&e, Error::InvalidAmount);
        }
        check_not_paused(&e);
        check_eligible(&e, &to);
        write_balance(&e, &to, read_balance(&e, &to) + amount);
        bump_instance(&e);
        e.events().publish((soroban_sdk::symbol_short!("mint"), to), amount);
    }

    // ── SEP-41 ──
    pub fn allowance(e: Env, from: Address, spender: Address) -> i128 {
        let a: Option<AllowanceValue> = e.storage().temporary().get(&Key::Allowance(from, spender));
        match a { Some(v) if v.expiration_ledger >= e.ledger().sequence() => v.amount, _ => 0 }
    }
    pub fn approve(e: Env, from: Address, spender: Address, amount: i128, expiration_ledger: u32) {
        from.require_auth();
        check_amount(&e, amount);
        if amount > 0 && expiration_ledger < e.ledger().sequence() {
            panic_with_error!(&e, Error::AllowanceExpired);
        }
        let k = Key::Allowance(from, spender);
        e.storage().temporary().set(&k, &AllowanceValue { amount, expiration_ledger });
        if amount > 0 {
            let live = expiration_ledger.saturating_sub(e.ledger().sequence());
            e.storage().temporary().extend_ttl(&k, live, live);
        }
    }
    pub fn balance(e: Env, id: Address) -> i128 { read_balance(&e, &id) }
    pub fn transfer(e: Env, from: Address, to: Address, amount: i128) {
        from.require_auth();
        move_balance(&e, &from, &to, amount);
        e.events().publish((soroban_sdk::symbol_short!("transfer"), from, to), amount);
    }
    pub fn transfer_from(e: Env, spender: Address, from: Address, to: Address, amount: i128) {
        spender.require_auth();
        check_amount(&e, amount);
        spend_allowance(&e, &from, &spender, amount);
        move_balance(&e, &from, &to, amount);
        e.events().publish((soroban_sdk::symbol_short!("transfer"), from, to), amount);
    }
    pub fn burn(e: Env, from: Address, amount: i128) {
        from.require_auth();
        check_not_paused(&e);
        check_amount(&e, amount);
        let b = read_balance(&e, &from);
        if b < amount { panic_with_error!(&e, Error::InsufficientBalance); }
        write_balance(&e, &from, b - amount);
    }
    pub fn burn_from(e: Env, spender: Address, from: Address, amount: i128) {
        spender.require_auth();
        check_not_paused(&e);
        check_amount(&e, amount);
        spend_allowance(&e, &from, &spender, amount);
        let b = read_balance(&e, &from);
        if b < amount { panic_with_error!(&e, Error::InsufficientBalance); }
        write_balance(&e, &from, b - amount);
    }
    pub fn decimals(e: Env) -> u32 { meta(&e).decimals }
    pub fn name(e: Env) -> String { meta(&e).name }
    pub fn symbol(e: Env) -> String { meta(&e).symbol }
}

#[cfg(test)]
mod test;

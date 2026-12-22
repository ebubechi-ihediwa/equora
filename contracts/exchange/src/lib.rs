#![no_std]
//! Equora exchange: atomic settlement of one matched secondary trade.
//!
//! `settle_trade` requires authorisation from BOTH the buyer and the seller over the exact arguments
//! (tokens, quantity, price, trade id). It then moves DUSD buyer→seller and equity seller→buyer in the same
//! invocation: if either transfer fails the whole transaction reverts. There is no admin, no operator and no
//! pathway for anyone else (including the Equora backend) to move user assets. A trade id can settle only once.

use soroban_sdk::{contract, contracterror, contractimpl, contracttype, panic_with_error, token, Address, BytesN, Env};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    InvalidAmount = 1,
    AlreadySettled = 2,
    SameParty = 3,
}

#[contracttype]
enum Key {
    Settled(BytesN<32>),
}

#[contract]
pub struct Exchange;

#[contractimpl]
impl Exchange {
    /// Returns the total payment moved (quantity × price, payment base units).
    pub fn settle_trade(
        e: Env,
        trade_id: BytesN<32>,
        buyer: Address,
        seller: Address,
        equity_token: Address,
        payment_token: Address,
        quantity: i128,
        price_per_share: i128,
    ) -> i128 {
        if quantity <= 0 || price_per_share <= 0 {
            panic_with_error!(&e, Error::InvalidAmount);
        }
        if buyer == seller {
            panic_with_error!(&e, Error::SameParty);
        }
        // Both parties authorise exactly these arguments.
        buyer.require_auth();
        seller.require_auth();

        let key = Key::Settled(trade_id.clone());
        if e.storage().persistent().has(&key) {
            panic_with_error!(&e, Error::AlreadySettled);
        }
        let total = quantity.checked_mul(price_per_share).unwrap_or_else(|| panic_with_error!(&e, Error::InvalidAmount));

        // Mark first; any failure below reverts the entire transaction (including this write).
        e.storage().persistent().set(&key, &true);
        e.storage().persistent().extend_ttl(&key, 17_280 * 30, 17_280 * 90);

        token::TokenClient::new(&e, &payment_token).transfer(&buyer, &seller, &total);
        token::TokenClient::new(&e, &equity_token).transfer(&seller, &buyer, &quantity);

        e.events().publish((soroban_sdk::symbol_short!("settled"), trade_id), (buyer, seller, quantity, total));
        total
    }

    pub fn is_settled(e: Env, trade_id: BytesN<32>) -> bool {
        e.storage().persistent().has(&Key::Settled(trade_id))
    }
}

#[cfg(test)]
mod test;

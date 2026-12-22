extern crate std;
use super::*;
use soroban_sdk::testutils::Address as _;
use soroban_sdk::{Env, String};

struct Ctx<'a> { e: Env, c: EquoraTokenClient<'a>, admin: Address, minter: Address }

fn setup(restricted: bool) -> Ctx<'static> {
    let e = Env::default();
    e.mock_all_auths();
    let id = e.register(EquoraToken, ());
    let c = EquoraTokenClient::new(&e, &id);
    let admin = Address::generate(&e);
    let minter = Address::generate(&e);
    c.initialize(&admin, &String::from_str(&e, "Astra Robotics Common (demo)"), &String::from_str(&e, "ASTRA"), &0, &restricted);
    c.set_minter(&minter, &true);
    Ctx { e, c, admin, minter }
}

#[test]
fn metadata_and_single_initialisation() {
    let x = setup(true);
    assert_eq!(x.c.symbol(), String::from_str(&x.e, "ASTRA"));
    assert_eq!(x.c.decimals(), 0);
    assert!(x.c.restricted());
    assert!(x.c.try_initialize(&x.admin, &String::from_str(&x.e, "x"), &String::from_str(&x.e, "x"), &0, &true).is_err());
}

#[test]
fn only_minters_can_mint_and_only_to_eligible() {
    let x = setup(true);
    let inv = Address::generate(&x.e);
    // not eligible yet -> rejected on-chain
    assert!(x.c.try_mint(&x.minter, &inv, &100).is_err());
    x.c.set_eligible(&inv, &true);
    x.c.mint(&x.minter, &inv, &100);
    assert_eq!(x.c.balance(&inv), 100);
    // a random address cannot mint, nor can the admin on a restricted (equity) token
    let rando = Address::generate(&x.e);
    assert!(x.c.try_mint(&rando, &inv, &1).is_err());
    assert!(x.c.try_mint(&x.admin, &inv, &1).is_err());
    assert_eq!(x.c.balance(&inv), 100);
    assert!(x.c.try_mint(&x.minter, &inv, &0).is_err());
}

#[test]
fn minting_requires_the_minters_authorisation() {
    let e = Env::default(); // NO mock_all_auths
    let id = e.register(EquoraToken, ());
    let c = EquoraTokenClient::new(&e, &id);
    let (admin, minter, inv) = (Address::generate(&e), Address::generate(&e), Address::generate(&e));
    e.mock_all_auths();
    c.initialize(&admin, &String::from_str(&e, "T"), &String::from_str(&e, "T"), &0, &true);
    c.set_minter(&minter, &true);
    c.set_eligible(&inv, &true);
    e.set_auths(&[]); // drop all authorisations
    assert!(c.try_mint(&minter, &inv, &5).is_err());
    assert!(c.try_set_eligible(&inv, &false).is_err()); // admin-only
    assert!(c.try_set_minter(&inv, &true).is_err());
}

#[test]
fn transfers_enforce_eligibility_balance_pause_and_amount() {
    let x = setup(true);
    let (a, b, c3) = (Address::generate(&x.e), Address::generate(&x.e), Address::generate(&x.e));
    x.c.set_eligible(&a, &true);
    x.c.set_eligible(&b, &true);
    x.c.mint(&x.minter, &a, &50);
    x.c.transfer(&a, &b, &20);
    assert_eq!((x.c.balance(&a), x.c.balance(&b)), (30, 20));
    assert!(x.c.try_transfer(&a, &c3, &1).is_err(), "ineligible recipient rejected");
    assert!(x.c.try_transfer(&a, &b, &31).is_err(), "insufficient balance rejected");
    assert!(x.c.try_transfer(&a, &b, &-1).is_err(), "negative amount rejected");
    x.c.set_eligible(&a, &false);
    assert!(x.c.try_transfer(&a, &b, &1).is_err(), "suspended sender rejected");
    x.c.set_eligible(&a, &true);
    x.c.set_paused(&true);
    assert!(x.c.try_transfer(&a, &b, &1).is_err(), "paused rejected");
    x.c.set_paused(&false);
    x.c.transfer(&a, &b, &1);
    assert_eq!(x.c.balance(&b), 21);
}

#[test]
fn allowances_and_transfer_from() {
    let x = setup(true);
    let (a, b, sp) = (Address::generate(&x.e), Address::generate(&x.e), Address::generate(&x.e));
    x.c.set_eligible(&a, &true); x.c.set_eligible(&b, &true);
    x.c.mint(&x.minter, &a, &10);
    assert!(x.c.try_transfer_from(&sp, &a, &b, &1).is_err(), "no allowance");
    x.c.approve(&a, &sp, &5, &(x.e.ledger().sequence() + 100));
    assert_eq!(x.c.allowance(&a, &sp), 5);
    x.c.transfer_from(&sp, &a, &b, &3);
    assert_eq!(x.c.allowance(&a, &sp), 2);
    assert!(x.c.try_transfer_from(&sp, &a, &b, &3).is_err(), "exceeds remaining allowance");
}

#[test]
fn unrestricted_demo_asset_is_admin_mintable_and_open() {
    let x = setup(false);
    let (a, b) = (Address::generate(&x.e), Address::generate(&x.e));
    x.c.mint(&x.admin, &a, &1_000);
    x.c.transfer(&a, &b, &400);
    assert_eq!((x.c.balance(&a), x.c.balance(&b)), (600, 400));
    x.c.burn(&b, &100);
    assert_eq!(x.c.balance(&b), 300);
}

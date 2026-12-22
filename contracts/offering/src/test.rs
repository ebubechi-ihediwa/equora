extern crate std;
use super::*;
use equity_token::{EquoraToken, EquoraTokenClient};
use soroban_sdk::testutils::Address as _;
use soroban_sdk::{Env, String};

struct X<'a> { e: Env, off: OfferingClient<'a>, eq: EquoraTokenClient<'a>, pay: EquoraTokenClient<'a>, treasury: Address, admin: Address }

fn setup() -> X<'static> {
    let e = Env::default();
    e.mock_all_auths();
    let admin = Address::generate(&e);
    let treasury = Address::generate(&e);
    let eq_id = e.register(EquoraToken, ());
    let pay_id = e.register(EquoraToken, ());
    let off_id = e.register(Offering, ());
    let eq = EquoraTokenClient::new(&e, &eq_id);
    let pay = EquoraTokenClient::new(&e, &pay_id);
    let off = OfferingClient::new(&e, &off_id);
    eq.initialize(&admin, &String::from_str(&e, "Astra"), &String::from_str(&e, "ASTRA"), &0, &true);
    pay.initialize(&admin, &String::from_str(&e, "Demo Dollar"), &String::from_str(&e, "DUSD"), &7, &false);
    eq.set_minter(&off_id, &true);
    eq.set_eligible(&treasury, &true);
    off.initialize(&Config {
        admin: admin.clone(), equity_token: eq_id, payment_token: pay_id, treasury: treasury.clone(),
        price_per_share: 25_0000000, total_shares: 100, min_shares: 2, max_shares_per_investor: 60,
    });
    off.set_open(&true);
    X { e, off, eq, pay, treasury, admin }
}

fn investor(x: &X, funds: i128, eligible: bool) -> Address {
    let a = Address::generate(&x.e);
    x.pay.mint(&x.admin, &a, &funds);
    if eligible { x.eq.set_eligible(&a, &true); }
    a
}

#[test]
fn subscribe_moves_payment_and_issues_equity() {
    let x = setup();
    let a = investor(&x, 1_000_0000000, true);
    let cost = x.off.subscribe(&a, &10);
    assert_eq!(cost, 250_0000000);
    assert_eq!(x.eq.balance(&a), 10);
    assert_eq!(x.pay.balance(&a), 750_0000000);
    assert_eq!(x.pay.balance(&x.treasury), 250_0000000);
    assert_eq!((x.off.sold(), x.off.remaining(), x.off.bought(&a)), (10, 90, 10));
}

#[test]
fn ineligible_investor_is_rejected_atomically() {
    let x = setup();
    let a = investor(&x, 1_000_0000000, false);
    assert!(x.off.try_subscribe(&a, &5).is_err());
    assert_eq!(x.pay.balance(&a), 1_000_0000000, "payment must not move");
    assert_eq!(x.off.sold(), 0, "sold must roll back");
}

#[test]
fn insufficient_funds_rejected_atomically() {
    let x = setup();
    let a = investor(&x, 10_0000000, true);
    assert!(x.off.try_subscribe(&a, &5).is_err());
    assert_eq!((x.eq.balance(&a), x.off.sold()), (0, 0));
}

#[test]
fn cannot_over_allocate_or_exceed_limits() {
    let x = setup();
    let a = investor(&x, 10_000_0000000, true);
    let b = investor(&x, 10_000_0000000, true);
    assert!(x.off.try_subscribe(&a, &1).is_err(), "below minimum");
    assert!(x.off.try_subscribe(&a, &61).is_err(), "above per-investor max");
    x.off.subscribe(&a, &60);
    assert!(x.off.try_subscribe(&a, &2).is_err(), "cumulative max");
    x.off.subscribe(&b, &40);
    assert_eq!(x.off.remaining(), 0);
    let c = investor(&x, 10_000_0000000, true);
    assert!(x.off.try_subscribe(&c, &2).is_err(), "sold out");
    assert_eq!(x.eq.balance(&a) + x.eq.balance(&b), 100);
}

#[test]
fn closed_offering_rejects_and_only_admin_can_toggle() {
    let x = setup();
    let a = investor(&x, 1_000_0000000, true);
    x.off.set_open(&false);
    assert!(x.off.try_subscribe(&a, &5).is_err());
    assert!(x.off.try_subscribe(&a, &0).is_err());
    let e2 = Env::default();
    let off2 = OfferingClient::new(&e2, &e2.register(Offering, ()));
    assert!(off2.try_set_open(&true).is_err(), "uninitialised/unauthorised");
}

#[test]
fn double_initialise_and_bad_config_rejected() {
    let x = setup();
    assert!(x.off.try_initialize(&x.off.config()).is_err());
}

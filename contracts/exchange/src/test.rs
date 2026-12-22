extern crate std;
use super::*;
use equity_token::{EquoraToken, EquoraTokenClient};
use soroban_sdk::testutils::Address as _;
use soroban_sdk::{Env, String};

struct X<'a> { e: Env, ex: ExchangeClient<'a>, eq: EquoraTokenClient<'a>, pay: EquoraTokenClient<'a>, buyer: Address, seller: Address }

fn setup() -> X<'static> {
    let e = Env::default();
    e.mock_all_auths();
    let admin = Address::generate(&e);
    let eq = EquoraTokenClient::new(&e, &e.register(EquoraToken, ()));
    let pay = EquoraTokenClient::new(&e, &e.register(EquoraToken, ()));
    let ex = ExchangeClient::new(&e, &e.register(Exchange, ()));
    eq.initialize(&admin, &String::from_str(&e, "Eq"), &String::from_str(&e, "EQ"), &0, &true);
    pay.initialize(&admin, &String::from_str(&e, "Demo Dollar"), &String::from_str(&e, "DUSD"), &7, &false);
    let (buyer, seller) = (Address::generate(&e), Address::generate(&e));
    eq.set_minter(&admin, &true);
    eq.set_eligible(&buyer, &true);
    eq.set_eligible(&seller, &true);
    eq.mint(&admin, &seller, &100);
    pay.mint(&admin, &buyer, &10_000_0000000);
    X { e, ex, eq, pay, buyer, seller }
}
fn id(e: &Env, n: u8) -> BytesN<32> { BytesN::from_array(e, &[n; 32]) }

#[test]
fn settles_both_legs_atomically_with_both_authorisations() {
    let x = setup();
    let total = x.ex.settle_trade(&id(&x.e, 1), &x.buyer, &x.seller, &x.eq.address, &x.pay.address, &10, &25_0000000);
    let auths = x.e.auths(); // recorded for the settle_trade call
    assert_eq!(total, 250_0000000);
    assert_eq!((x.eq.balance(&x.seller), x.eq.balance(&x.buyer)), (90, 10));
    assert_eq!((x.pay.balance(&x.buyer), x.pay.balance(&x.seller)), (9_750_0000000, 250_0000000));
    assert!(x.ex.is_settled(&id(&x.e, 1)));
    // the recorded authorisations include BOTH counterparties
    assert!(auths.iter().any(|(a, _)| *a == x.buyer));
    assert!(auths.iter().any(|(a, _)| *a == x.seller));
}

#[test]
fn a_trade_id_settles_only_once() {
    let x = setup();
    x.ex.settle_trade(&id(&x.e, 2), &x.buyer, &x.seller, &x.eq.address, &x.pay.address, &5, &1_0000000);
    assert!(x.ex.try_settle_trade(&id(&x.e, 2), &x.buyer, &x.seller, &x.eq.address, &x.pay.address, &5, &1_0000000).is_err());
    assert_eq!(x.eq.balance(&x.buyer), 5);
}

#[test]
fn failure_of_either_leg_reverts_everything() {
    let x = setup();
    // seller lacks shares
    assert!(x.ex.try_settle_trade(&id(&x.e, 3), &x.buyer, &x.seller, &x.eq.address, &x.pay.address, &101, &1_0000000).is_err());
    // buyer lacks funds
    assert!(x.ex.try_settle_trade(&id(&x.e, 4), &x.buyer, &x.seller, &x.eq.address, &x.pay.address, &50, &1_000_0000000).is_err());
    // buyer not eligible on-chain
    let stranger = Address::generate(&x.e);
    x.pay.mint(&x.pay.admin(), &stranger, &1_000_0000000);
    assert!(x.ex.try_settle_trade(&id(&x.e, 5), &stranger, &x.seller, &x.eq.address, &x.pay.address, &1, &1_0000000).is_err());
    assert_eq!((x.eq.balance(&x.seller), x.pay.balance(&x.seller)), (100, 0));
    assert_eq!(x.pay.balance(&x.buyer), 10_000_0000000);
    assert!(!x.ex.is_settled(&id(&x.e, 3)) && !x.ex.is_settled(&id(&x.e, 4)) && !x.ex.is_settled(&id(&x.e, 5)));
}

#[test]
fn rejects_bad_inputs() {
    let x = setup();
    assert!(x.ex.try_settle_trade(&id(&x.e, 6), &x.buyer, &x.seller, &x.eq.address, &x.pay.address, &0, &1).is_err());
    assert!(x.ex.try_settle_trade(&id(&x.e, 7), &x.buyer, &x.seller, &x.eq.address, &x.pay.address, &1, &-1).is_err());
    assert!(x.ex.try_settle_trade(&id(&x.e, 8), &x.buyer, &x.buyer, &x.eq.address, &x.pay.address, &1, &1).is_err());
}

#[test]
fn missing_counterparty_authorisation_fails() {
    let e = Env::default();
    let admin = Address::generate(&e);
    e.mock_all_auths();
    let eq = EquoraTokenClient::new(&e, &e.register(EquoraToken, ()));
    let pay = EquoraTokenClient::new(&e, &e.register(EquoraToken, ()));
    let ex = ExchangeClient::new(&e, &e.register(Exchange, ()));
    eq.initialize(&admin, &String::from_str(&e, "Eq"), &String::from_str(&e, "EQ"), &0, &true);
    pay.initialize(&admin, &String::from_str(&e, "D"), &String::from_str(&e, "D"), &7, &false);
    let (b, s) = (Address::generate(&e), Address::generate(&e));
    eq.set_minter(&admin, &true); eq.set_eligible(&b, &true); eq.set_eligible(&s, &true);
    eq.mint(&admin, &s, &10); pay.mint(&admin, &b, &100_0000000);
    e.set_auths(&[]); // nobody authorised anything
    assert!(ex.try_settle_trade(&id(&e, 9), &b, &s, &eq.address, &pay.address, &1, &1_0000000).is_err());
    assert_eq!(eq.balance(&s), 10);
}

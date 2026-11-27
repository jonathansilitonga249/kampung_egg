import { AlertTriangle, Minus, Plus, ShoppingBasket, Store, Trash2, X } from "lucide-react";
import { groupCartLinesByFarm } from "./cartUtils.js";
import { idr } from "./format.js";
import ModalFarmBackdrop from "./ModalFarmBackdrop.jsx";

export default function CartDrawer({
  open,
  cart,
  stockCheckError,
  stockCheckBusy,
  language,
  t,
  busy,
  onClose,
  onChangeQuantity,
  onRemove,
  onCheckout,
}) {
  if (!open) return null;
  const total = cart.reduce((sum, line) => sum + line.quantity * line.unit_price, 0);
  const hasStockProblem = Boolean(stockCheckError) || cart.some((line) => line.stock_limit < line.quantity || line.stock_limit <= 0);
  const formatStock = (line) => line.stock_limit <= 0 ? t.outOfStock : `${t.stock}: ${line.stock_limit}`;
  const farmGroups = groupCartLinesByFarm(cart);

  return (
    <div className="cart-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <ModalFarmBackdrop />
        <div className="cart-drawer__head">
          <div className="cart-drawer__title">
            <span className="cart-drawer__icon"><ShoppingBasket size={19} /></span>
            <div>
              <h2 id="cart-title">{t.cart}</h2>
              <p>{cart.length} {t.cartLines} · {farmGroups.length} {t.cartFarms}</p>
            </div>
          </div>
          <button className="icon-button" onClick={onClose} aria-label={t.close}><X size={17} /></button>
        </div>

        {!cart.length ? (
          <div className="cart-empty">
            <ShoppingBasket size={36} />
            <h3>{t.cartEmptyTitle}</h3>
            <p>{t.cartEmpty}</p>
            <button className="button button--outline" onClick={onClose}>{t.continueShopping}</button>
          </div>
        ) : (
          <>
            <div className="cart-lines">
              {farmGroups.map((group) => (
                <section className="cart-farm-group" key={group.farm_id}>
                  <div className="cart-farm-group__head"><Store size={15} /><strong>{group.farm_name || t.farmer}</strong></div>
                  {group.lines.map((line) => {
                    const invalid = line.stock_limit < line.quantity || line.stock_limit <= 0;
                    return (
                      <article className={`cart-line${invalid ? " cart-line--invalid" : ""}`} key={line.key}>
                        <div className="cart-line__head">
                          <div>
                            <h3>{line.product_name}</h3>
                            <p>{line.batch_label || t.livePoultry}</p>
                          </div>
                          <button className="icon-button cart-remove" disabled={busy || stockCheckBusy} onClick={() => onRemove(line.key)} aria-label={`${t.remove} ${line.product_name}`}>
                            <Trash2 size={15} />
                          </button>
                        </div>
                        <div className="cart-line__stock">
                          <span className={invalid ? "cart-stock--invalid" : ""}>{formatStock(line)}</span>
                          {invalid && <span className="cart-stock-warning"><AlertTriangle size={13} />{t.staleStock}</span>}
                        </div>
                        <div className="cart-line__foot">
                          <div className="quantity-control" aria-label={`${t.quantity} ${line.product_name}`}>
                            <button onClick={() => onChangeQuantity(line.key, line.quantity - 1)} disabled={busy || stockCheckBusy || line.quantity <= 1} aria-label={t.decrease}>
                              <Minus size={14} />
                            </button>
                            <input
                              type="number"
                              min="1"
                              max={Math.max(line.stock_limit, line.quantity)}
                              value={line.quantity}
                              disabled={busy || stockCheckBusy}
                              onChange={(event) => onChangeQuantity(line.key, Number(event.target.value))}
                              aria-label={t.quantity}
                            />
                            <button onClick={() => onChangeQuantity(line.key, line.quantity + 1)} disabled={busy || stockCheckBusy || invalid || line.quantity >= line.stock_limit} aria-label={t.increase}>
                              <Plus size={14} />
                            </button>
                          </div>
                          <strong>{idr(line.quantity * line.unit_price, language)}</strong>
                        </div>
                      </article>
                    );
                  })}
                  <div className="cart-farm-group__subtotal"><span>{t.farmSubtotal}</span><strong>{idr(group.lines.reduce((sum, line) => sum + line.quantity * line.unit_price, 0), language)}</strong></div>
                </section>
              ))}
            </div>
            <div className="cart-checkout">
              {hasStockProblem && <div className="alert cart-alert"><AlertTriangle size={15} />{stockCheckError || t.adjustCartBeforeCheckout}</div>}
              <div className="cart-total"><span>{t.amount}</span><strong>{idr(total, language)}</strong></div>
              <button className="button cart-checkout__button" onClick={onCheckout} disabled={busy || hasStockProblem}>
                <ShoppingBasket size={17} />{busy ? t.checkingStock : t.checkout}
              </button>
              <button className="link-button cart-continue" onClick={onClose}>{t.continueShopping}</button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

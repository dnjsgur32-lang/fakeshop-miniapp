import { useEffect, useMemo, useState } from "react";

const PRODUCTS = [
    { id: "p1", name: "단백질 쉐이크", price: 39000 },
    { id: "p2", name: "리프팅 스트랩", price: 12000 },
    { id: "p3", name: "폼롤러", price: 18000 },
];

function getTg() {
    return window?.Telegram?.WebApp;
}

export default function App() {
    const [cart, setCart] = useState(() => new Map()); // id -> qty

    const items = useMemo(() => {
        return PRODUCTS
            .filter((p) => cart.has(p.id))
            .map((p) => ({
                ...p,
                qty: cart.get(p.id),
            }));
    }, [cart]);

    const total = useMemo(() => {
        return items.reduce((sum, it) => sum + it.price * it.qty, 0);
    }, [items]);

    const add = (id) => {
        setCart((prev) => {
            const next = new Map(prev);
            next.set(id, (next.get(id) || 0) + 1);
            return next;
        });
    };

    const remove = (id) => {
        setCart((prev) => {
            const next = new Map(prev);
            const cur = next.get(id) || 0;
            if (cur <= 1) next.delete(id);
            else next.set(id, cur - 1);
            return next;
        });
    };

    // Telegram WebApp MainButton 연동
    useEffect(() => {
        const tg = getTg();
        if (!tg) return;

        tg.ready();
        tg.expand?.();

        const mainButton = tg.MainButton;

        const updateMainButton = () => {
            if (!items.length) {
                mainButton.hide();
                return;
            }
            mainButton.setText(`주문하기 · ₩${total.toLocaleString("ko-KR")}`);
            mainButton.show();
            mainButton.enable();
        };

        const onClick = () => {
            // sendData는 최대 4096바이트 권장. 상품 id/qty 위주로 작게 보내는 게 안전.
            const payload = {
                items: items.map((it) => ({
                    id: it.id,
                    name: it.name,
                    price: it.price,
                    qty: it.qty,
                })),
                total,
                createdAt: new Date().toISOString(),
            };

            tg.sendData(JSON.stringify(payload));
            // sendData 호출 후 미니앱이 닫힐 수 있음(정상 동작)
        };

        updateMainButton();
        mainButton.onClick(onClick);

        // items/total이 바뀔 때마다 버튼 갱신
        return () => {
            mainButton.offClick(onClick);
            mainButton.hide();
        };
    }, [items, total]);

    return (
        <div style={{ padding: 16, fontFamily: "system-ui, -apple-system, Segoe UI, Roboto" }}>
            <h2 style={{ margin: "0 0 12px" }}>FakeShop</h2>

            <div style={{ display: "grid", gap: 12 }}>
                {PRODUCTS.map((p) => {
                    const qty = cart.get(p.id) || 0;
                    return (
                        <div
                            key={p.id}
                            style={{
                                border: "1px solid #ddd",
                                borderRadius: 12,
                                padding: 12,
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                            }}
                        >
                            <div>
                                <div style={{ fontWeight: 700 }}>{p.name}</div>
                                <div style={{ opacity: 0.7 }}>₩{p.price.toLocaleString("ko-KR")}</div>
                            </div>

                            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                                <button onClick={() => remove(p.id)} disabled={qty === 0}>
                                    -
                                </button>
                                <div style={{ minWidth: 24, textAlign: "center" }}>{qty}</div>
                                <button onClick={() => add(p.id)}>+</button>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div style={{ marginTop: 16, paddingTop: 12, borderTop: "1px solid #eee" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <div style={{ fontWeight: 700 }}>합계</div>
                    <div style={{ fontWeight: 700 }}>₩{total.toLocaleString("ko-KR")}</div>
                </div>
                <div style={{ marginTop: 6, opacity: 0.7, fontSize: 12 }}>
                    Telegram에서 장바구니 담고 하단 “주문하기” 버튼 누르면 봇으로 주문 데이터가 전송됩니다.
                </div>
            </div>
        </div>
    );

}

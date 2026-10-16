import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import './BusinessManager.css'

export default function BusinessManager({ user }) {
  const [tab, setTab] = useState('Overview')
  const [sales, setSales] = useState([])
  const [expenses, setExpenses] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadData() {
    if (!user?.id) return

    setLoading(true)
    setError('')

    const [salesResult, expensesResult, productsResult] =
      await Promise.all([
        supabase.from('skillbiz_sales')
          .select('*').eq('user_id', user.id)
          .order('sale_date', { ascending: false }),
        supabase.from('skillbiz_expenses')
          .select('*').eq('user_id', user.id)
          .order('expense_date', { ascending: false }),
        supabase.from('skillbiz_products')
          .select('*').eq('user_id', user.id)
          .order('created_at', { ascending: false }),
      ])

    const failed = [
      salesResult.error,
      expensesResult.error,
      productsResult.error,
    ].find(Boolean)

    if (failed) {
      setError(failed.message)
    } else {
      setSales(salesResult.data || [])
      setExpenses(expensesResult.data || [])
      setProducts(productsResult.data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [user?.id])

  const money = value =>
    new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: 2,
    }).format(Number(value) || 0)

  const revenue = sales.reduce(
    (sum, sale) => sum + Number(sale.total_amount || 0), 0
  )

  const spending = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0), 0
  )

  const stockValue = products.reduce(
    (sum, product) =>
      sum + Number(product.cost_price || 0) *
      Number(product.quantity || 0), 0
  )

  const lowStock = products.filter(
    product =>
      Number(product.quantity) <=
      Number(product.low_stock_threshold)
  ).length

  return (
    <div className="bm">
      <header className="bm-header">
        <div>
          <span className="bm-eyebrow">YOUR BUSINESS, ORGANIZED</span>
          <h2>Business Manager</h2>
          <p>Track your money, sales, expenses and products.</p>
        </div>
        <button className="bm-refresh" onClick={loadData}>
          Refresh
        </button>
      </header>

      <nav className="bm-tabs">
        {['Overview', 'Sales', 'Expenses', 'Inventory'].map(item => (
          <button
            key={item}
            className={tab === item ? 'active' : ''}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}
      </nav>

      {error && (
        <div className="bm-error">
          Could not load business data: {error}
        </div>
      )}

      {loading ? (
        <div className="bm-empty">Loading your business data...</div>
      ) : (
        <>
          {tab === 'Overview' && (
            <>
              <div className="bm-stats">
                <article className="bm-card">
                  <span>Total Sales</span>
                  <strong>{money(revenue)}</strong>
                  <small>{sales.length} sales recorded</small>
                </article>

                <article className="bm-card">
                  <span>Total Expenses</span>
                  <strong>{money(spending)}</strong>
                  <small>{expenses.length} expenses recorded</small>
                </article>

                <article className="bm-card">
                  <span>Estimated Balance</span>
                  <strong>{money(revenue - spending)}</strong>
                  <small>Sales minus recorded expenses</small>
                </article>

                <article className="bm-card">
                  <span>Products</span>
                  <strong>{products.length}</strong>
                  <small>{lowStock} low-stock items</small>
                </article>
              </div>

              <section className="bm-panel">
                <h3>Business Snapshot</h3>
                <p>
                  Inventory cost value: <strong>{money(stockValue)}</strong>
                </p>
                <p>
                  Keep your sales, spending and stock records up to date
                  to understand how your business is performing.
                </p>
              </section>
            </>
          )}

          {tab === 'Sales' && (
            <section className="bm-panel">
              <h3>Record a Sale</h3>
              <p>Enter a product or service sold to a customer.</p>

              <form className="bm-form" onSubmit={async (event) => {
                event.preventDefault()
                const form = event.currentTarget
                const data = new FormData(form)
                const quantity = Number(data.get('quantity'))
                const price = Number(data.get('unit_price'))

                if (!user?.id || quantity <= 0 || price < 0) {
                  setError('Enter a valid quantity and price.')
                  return
                }

                const { error: saveError } = await supabase
                  .from('skillbiz_sales')
                  .insert([{
                    user_id: user.id,
                    product_name: String(data.get('product_name')).trim(),
                    quantity,
                    unit_price: price,
                    total_amount: quantity * price,
                    payment_method: data.get('payment_method'),
                    sale_date: data.get('sale_date'),
                    notes: String(data.get('notes') || '').trim()
                  }])

                if (saveError) {
                  setError(saveError.message)
                  return
                }

                form.reset()
                setError('')
                await loadData()
              }}>
                <label>
                  Product or service
                  <input name="product_name" required maxLength="120"
                    placeholder="e.g. Graphic design" />
                </label>

                <div className="bm-form-row">
                  <label>
                    Quantity
                    <input name="quantity" type="number" min="1"
                      step="1" defaultValue="1" required />
                  </label>
                  <label>
                    Price per item (₦)
                    <input name="unit_price" type="number" min="0"
                      step="0.01" required placeholder="0.00" />
                  </label>
                </div>

                <label>
                  Payment method
                  <select name="payment_method" defaultValue="Cash">
                    <option>Cash</option>
                    <option>Bank Transfer</option>
                    <option>POS</option>
                    <option>Other</option>
                  </select>
                </label>

                <label>
                  Sale date
                  <input name="sale_date" type="date"
                    defaultValue={new Date().toLocaleDateString('en-CA')}
                    required />
                </label>

                <label>
                  Notes (optional)
                  <textarea name="notes" rows="2"
                    placeholder="Additional details" />
                </label>

                <button className="bm-submit" type="submit">
                  Save Sale
                </button>
              </form>

              <div className="bm-placeholder">
                <strong>Sales summary</strong><br />
                Records: {sales.length}<br />
                Total revenue: {money(revenue)}
              </div>

              {sales.length > 0 && (
                <div className="bm-table-wrap">
                  <table className="bm-table">
                    <thead>
                      <tr>
                        <th>Product / Service</th>
                        <th>Quantity</th>
                        <th>Total</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sales.map(sale => (
                        <tr key={sale.id}>
                          <td>{sale.product_name}</td>
                          <td>{sale.quantity}</td>
                          <td>{money(sale.total_amount)}</td>
                          <td>{sale.sale_date}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {tab === 'Expenses' && (
            <section className="bm-panel">
              <h3>Record an Expense</h3>
              <p>Track money spent on running your business.</p>

              <form className="bm-form" onSubmit={async (event) => {
                event.preventDefault()
                const form = event.currentTarget
                const data = new FormData(form)
                const amount = Number(data.get('amount'))

                if (!user?.id || !Number.isFinite(amount) || amount <= 0) {
                  setError('Enter a valid expense amount.')
                  return
                }

                const { error: saveError } = await supabase
                  .from('skillbiz_expenses')
                  .insert([{
                    user_id: user.id,
                    category: data.get('category'),
                    description: String(data.get('description')).trim(),
                    amount,
                    expense_date: data.get('expense_date')
                  }])

                if (saveError) {
                  setError(saveError.message)
                  return
                }

                form.reset()
                setError('')
                await loadData()
              }}>
                <label>
                  Expense category
                  <select name="category" defaultValue="Materials" required>
                    <option>Materials</option>
                    <option>Transport</option>
                    <option>Rent</option>
                    <option>Electricity</option>
                    <option>Internet and Data</option>
                    <option>Equipment</option>
                    <option>Staff Wages</option>
                    <option>Marketing</option>
                    <option>Other</option>
                  </select>
                </label>

                <label>
                  Description
                  <input name="description" required maxLength="200"
                    placeholder="e.g. Materials purchased for a job" />
                </label>

                <label>
                  Amount spent (₦)
                  <input name="amount" type="number" min="0.01"
                    step="0.01" required placeholder="0.00" />
                </label>

                <label>
                  Expense date
                  <input name="expense_date" type="date"
                    defaultValue={new Date().toLocaleDateString('en-CA')}
                    required />
                </label>

                <button className="bm-submit" type="submit">
                  Save Expense
                </button>
              </form>

              <div className="bm-placeholder">
                <strong>Expense summary</strong><br />
                Records: {expenses.length}<br />
                Total spending: {money(spending)}
              </div>

              {expenses.length > 0 && (
                <div className="bm-table-wrap">
                  <table className="bm-table">
                    <thead>
                      <tr>
                        <th>Category</th>
                        <th>Description</th>
                        <th>Amount</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {expenses.map(expense => (
                        <tr key={expense.id}>
                          <td>{expense.category}</td>
                          <td>{expense.description}</td>
                          <td>{money(expense.amount)}</td>
                          <td>{expense.expense_date}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {tab === 'Inventory' && (
            <section className="bm-panel">
              <h3>Add a Product</h3>
              <p>Manage products, prices and stock levels.</p>

              <form className="bm-form" onSubmit={async (event) => {
                event.preventDefault()
                const form = event.currentTarget
                const data = new FormData(form)
                const quantity = Number(data.get('quantity'))
                const cost = Number(data.get('cost_price'))
                const price = Number(data.get('selling_price'))
                const threshold = Number(data.get('low_stock_threshold'))

                if (
                  !user?.id ||
                  quantity < 0 ||
                  cost < 0 ||
                  price < 0 ||
                  threshold < 0
                ) {
                  setError('Enter valid product values.')
                  return
                }

                const { error: saveError } = await supabase
                  .from('skillbiz_products')
                  .insert([{
                    user_id: user.id,
                    name: String(data.get('name')).trim(),
                    sku: String(data.get('sku') || '').trim() || null,
                    cost_price: cost,
                    selling_price: price,
                    quantity,
                    low_stock_threshold: threshold
                  }])

                if (saveError) {
                  setError(saveError.message)
                  return
                }

                form.reset()
                setError('')
                await loadData()
              }}>
                <label>
                  Product name
                  <input name="name" required maxLength="120"
                    placeholder="e.g. Essential T-shirt" />
                </label>

                <label>
                  SKU code (optional)
                  <input name="sku" maxLength="80"
                    placeholder="e.g. TEE-BLK-001" />
                </label>

                <div className="bm-form-row">
                  <label>
                    Cost price (₦)
                    <input name="cost_price" type="number"
                      min="0" step="0.01" required placeholder="0" />
                  </label>

                  <label>
                    Selling price (₦)
                    <input name="selling_price" type="number"
                      min="0" step="0.01" required placeholder="0" />
                  </label>
                </div>

                <div className="bm-form-row">
                  <label>
                    Quantity in stock
                    <input name="quantity" type="number"
                      min="0" step="1" required defaultValue="0" />
                  </label>

                  <label>
                    Low-stock alert level
                    <input name="low_stock_threshold" type="number"
                      min="0" step="1" required defaultValue="5" />
                  </label>
                </div>

                <button className="bm-submit" type="submit">
                  Add Product
                </button>
              </form>

              <h3>Product Inventory ({products.length})</h3>

              {products.length === 0 ? (
                <div className="bm-placeholder">
                  No products yet. Add your first product above.
                </div>
              ) : (
                <div className="bm-table-wrap">
                  <table className="bm-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>SKU</th>
                        <th>Quantity</th>
                        <th>Cost Price</th>
                        <th>Selling Price</th>
                        <th>Stock Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map(product => (
                        <tr key={product.id}>
                          <td>{product.name}</td>
                          <td>{product.sku || '—'}</td>
                          <td>{product.quantity}</td>
                          <td>{money(product.cost_price)}</td>
                          <td>{money(product.selling_price)}</td>
                          <td>
                            {Number(product.quantity) <=
                            Number(product.low_stock_threshold)
                              ? '⚠️ Low stock'
                              : 'In stock'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="bm-placeholder">
                Total inventory cost value: <strong>{money(stockValue)}</strong>
                <br />
                Products requiring restocking: <strong>{lowStock}</strong>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}

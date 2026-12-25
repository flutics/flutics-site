import { Link } from 'react-router-dom';
import { CodeBlock } from '../CodeBlock';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function DolibarrMigrationPage() {
  usePageMeta(
    'Dolibarr migration — Flutics docs',
    'Import Dolibarr CSV exports into Flutics Sales, Inventory, and Billing: entity order, headers, encodings, dates, money, idempotent re-imports, and troubleshooting.',
    '/docs/dolibarr-migration',
  );

  return (
    <article className="docs-prose">
      <h1>Migrating from Dolibarr</h1>
      <p className="docs-lead">
        The Import app (Importação) loads Dolibarr CSV exports into Sales, Inventory, and Billing. It supports nine entity
        CSVs plus an opening-stock file, validates every row against the current workspace before writing, and keys records
        by Dolibarr external references so re-importing updates instead of duplicating.
      </p>

      <h2 id="entities">What migrates, in import order</h2>
      <p>
        Process files in this order. Earlier entities create the records that later rows resolve: contacts need companies,
        quotes and orders need customers and products, orders can reference quotes, and payments need invoices.
      </p>
      <div className="docs-table-wrap">
        <table className="docs-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Import app field</th>
              <th>Target</th>
              <th>Key fields and notes</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>1</td>
              <td>
                Clientes <code>customers</code>
              </td>
              <td>Sales accounts and Billing clients</td>
              <td>
                Name; stable key from ID, customer code, or name. Optional trade name, tax ID, email, phone, address,
                country. Country accepts Brazil/Brasil or an ISO-2 code; unknown names are ignored with a warning.
              </td>
            </tr>
            <tr>
              <td>2</td>
              <td>
                Contatos <code>contacts</code>
              </td>
              <td>Sales contacts</td>
              <td>
                Name (from first/last name columns when present), linked to a customer when company columns are present
                and resolvable by ID, code, or company name. Optional email, phone, job title, role.
              </td>
            </tr>
            <tr>
              <td>3</td>
              <td>
                Produtos <code>products</code>
              </td>
              <td>Sales products and Inventory items</td>
              <td>
                Required SKU (<code>Ref.</code>) and name (<code>Label</code>). Optional price, unit, category, minimum
                stock, cost. Stock items are created in batches of up to 500.
              </td>
            </tr>
            <tr>
              <td>4</td>
              <td>
                Estoque inicial <code>stockBalances</code>
              </td>
              <td>Inventory opening stock</td>
              <td>
                SKU and positive quantity; optional location, unit cost, reason. An empty location uses the workspace
                default location.
              </td>
            </tr>
            <tr>
              <td>5</td>
              <td>
                Fornecedores <code>suppliers</code>
              </td>
              <td>Inventory suppliers</td>
              <td>
                Name; optional supplier code, tax ID, email, phone, active/inactive status, payment terms.
              </td>
            </tr>
            <tr>
              <td>6</td>
              <td>
                Propostas <code>quotes</code>
              </td>
              <td>Sales quotes</td>
              <td>
                One row per line item with the document header repeated. Needs a quote reference, customer, product/SKU,
                and quantity; optional dates, validity, status, price, discount, notes.
              </td>
            </tr>
            <tr>
              <td>7</td>
              <td>
                Pedidos <code>orders</code>
              </td>
              <td>Sales orders</td>
              <td>
                Same line-item shape as quotes. If a source quote reference/ID is filled, the quote must exist. Optional
                promised date and payment terms.
              </td>
            </tr>
            <tr>
              <td>8</td>
              <td>
                Faturas <code>invoices</code>
              </td>
              <td>Billing invoices</td>
              <td>
                Customer, total, and status; optional invoice number/ref and issue, due, and closing dates. Status and the
                paid flag drive paid state; credit-note negatives are rejected.
              </td>
            </tr>
            <tr>
              <td>9</td>
              <td>
                Pagamentos <code>payments</code>
              </td>
              <td>Billing payments</td>
              <td>
                Invoice ID or reference, positive amount, and (when present) payment date; optional method. Payments cannot
                target a draft invoice.
              </td>
            </tr>
            <tr>
              <td>10</td>
              <td>
                Contas a pagar <code>supplierBills</code>
              </td>
              <td>Billing supplier bills</td>
              <td>
                Supplier name, total, and due date; optional document number, issue/payment dates. Draft and cancelled
                supplier bills are rejected.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="exporting">1. Export CSVs from Dolibarr</h2>
      <p>
        Export each module list from Dolibarr. The built-in templates below are also downloadable from the Import app with{' '}
        <em>Baixar modelo CSV</em> when the <code>Dolibarr (CSV)</code> preset is selected; each contains one sample body row.
        Headers are matched without accents or case, and Portuguese, English, and French Dolibarr names are recognized.
      </p>
      <CodeBlock label="Example CSV (clientes)">
        {`Id;Nome;Código de Cliente;Phone;E-mail
101;Comercial Aurora Ltda;CLI-AUR;1133334444;compras@aurora.example`}
      </CodeBlock>
      <div className="docs-table-wrap">
        <table className="docs-table">
          <thead>
            <tr>
              <th>Field</th>
              <th>Template headers</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>customers</code>
              </td>
              <td>
                <code>
                  Id;Name;Nome alternativo;Código de Cliente;Endereço;CEP;Município;Estado/Província;Country;Código do
                  país;Phone;E-mail;ID profissional 1
                </code>
              </td>
            </tr>
            <tr>
              <td>
                <code>contacts</code>
              </td>
              <td>
                <code>
                  ID do contato;Sobrenome;Primeiro nome;Cargo;EMail;Phone;Mobile;ID da empresa;Company name
                </code>
              </td>
            </tr>
            <tr>
              <td>
                <code>products</code>
              </td>
              <td>
                <code>Id;Ref.;Label;Type;Preço Unit. (liq.);Preço Unit. Total</code>
              </td>
            </tr>
            <tr>
              <td>
                <code>stockBalances</code>
              </td>
              <td>
                <code>Ref.;SKU;Quantidade;Armazém;Custo</code>
              </td>
            </tr>
            <tr>
              <td>
                <code>suppliers</code>
              </td>
              <td>
                <code>Id;Nome;Código de fornecedor;Phone;E-mail;ID profissional 1;Estado;Condições de pagamento</code>
              </td>
            </tr>
            <tr>
              <td>
                <code>quotes</code>
              </td>
              <td>
                <code>
                  Ref. proposta;Company name;Status;Data proposta;Data de validade;Ref. produto;Quantidade;Preço Unit.
                  (liq.)
                </code>
              </td>
            </tr>
            <tr>
              <td>
                <code>orders</code>
              </td>
              <td>
                <code>
                  Ref. pedido;Company name;Ref. proposta;Status;Data de entrega;Ref. produto;Quantidade;Preço Unit. (liq.)
                </code>
              </td>
            </tr>
            <tr>
              <td>
                <code>invoices</code>
              </td>
              <td>
                <code>
                  ID da empresa;Company name;ID fatura;Ref. fatura;Invoice date;Data Vencimento;Total (sem imposto);Total;Total
                  do ICMS;Pago completamente;Status da fatura
                </code>
              </td>
            </tr>
            <tr>
              <td>
                <code>payments</code>
              </td>
              <td>
                <code>
                  ID da empresa;Company name;ID fatura;Ref. fatura;Total;Paid completely;Status da fatura;ID pagamento;Ref.
                  do pagamento;Valor Pagamento;Valor do pagamento distribuído na fatura;Date of payment;Forma de pagamento
                  (etiqueta)
                </code>
              </td>
            </tr>
            <tr>
              <td>
                <code>supplierBills</code>
              </td>
              <td>
                <code>
                  Id;Ref. fatura fornecedor;Fornecedor;Invoice number;Invoice date;Data Vencimento;Total;Pago
                  completamente;Status
                </code>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <ul>
        <li>
          <strong>Encoding:</strong> UTF-8 (with or without BOM) is preferred. Invalid UTF-8 falls back to Windows-1252
          (Latin-1), and a BOM is stripped automatically.
        </li>
        <li>
          <strong>Delimiter:</strong> <code>;</code> or <code>,</code> is detected from the header line. An Excel{' '}
          <code>sep=;</code> or <code>sep=,</code> first line is honored, blank lines are skipped, and quoted cells with
          doubled quotes or line breaks are supported. A trailing empty column is ignored.
        </li>
        <li>
          <strong>Manual mapping:</strong> after <em>Analisar arquivos</em>, open the mapping panel for any entity to remap a
          field to a different CSV column. <code>CSV genérico</code> expects snake_case field names.
        </li>
        <li>
          <strong>Dates:</strong> <code>DD/MM/YYYY</code> (Brazilian) and ISO <code>YYYY-MM-DD</code> are accepted, with an
          optional time and timezone offset. Invalid calendar dates or times fail on the reported file line.
        </li>
        <li>
          <strong>Money:</strong> both <code>1.234,56</code> and <code>1,234.56</code> are parsed without float drift,
          rounded half-up, and stored in cents; <code>R$</code>, <code>$</code>, <code>€</code>, <code>£</code>, and spaces
          are stripped. Negative prices, totals, and costs are rejected. Quantities accept comma or dot decimals, up to four
          places.
        </li>
      </ul>

      <h2 id="run">2. Preview, import, and re-import safely</h2>
      <ol>
        <li>
          Open <strong>Importação</strong>, keep the <code>Dolibarr (CSV)</code> preset, and add files or pasted CSV text
          per entity in the order above.
        </li>
        <li>
          Click <em>Analisar arquivos</em>. This is the dry run: nothing is written. It loads existing external references
          from Sales, Inventory, and Billing, classifies each row as new or existing, and shows counts plus row messages by
          file line. Errors block only their own row; valid rows stay importable.
        </li>
        <li>
          Click <em>Importar registros válidos</em> (or <em>Importar</em>) and confirm. The result shows created, updated,
          skipped (rows rejected during preview), and failed counts, plus Inventory item counts and errors. Use{' '}
          <em>Exportar erros (CSV)</em> to download the error list. Recent runs appear under <em>Histórico recente</em>;
          a run is marked <code>completed</code> only when there are no failed or skipped rows or item failures.
        </li>
        <li>
          Re-run freely: each row gets a stable reference <code>dolibarr:&lt;namespace&gt;:&lt;key&gt;</code> derived from
          its Dolibarr ID, then code/ref, then name. Existing keys are classified as existing and updated in place, not
          created again. Identical duplicate rows inside one file are dropped; the same key with different data is an
          error. A repeated opening-stock row with the same reference, SKU, location, and quantity is a no-op; a different
          quantity, SKU, or location is rejected. For products, choose whether existing Inventory SKUs are skipped or
          updated in the preview.
        </li>
      </ol>

      <h2 id="verify">3. Verify in Sales, Inventory, and Billing</h2>
      <div className="docs-table-wrap">
        <table className="docs-table">
          <thead>
            <tr>
              <th>App</th>
              <th>What to check</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Sales (Vendas)</td>
              <td>Companies, contacts, products, quotes, and orders from steps 1, 2, 3, 6, and 7. Orders show their source quote when provided.</td>
            </tr>
            <tr>
              <td>Inventory (Estoque)</td>
              <td>Items created from products, opening stock movements/balances, and suppliers from steps 3, 4, and 5.</td>
            </tr>
            <tr>
              <td>Billing (Faturamento)</td>
              <td>Clients, invoices, payments, and supplier bills from steps 1, 8, 9, and 10, with paid states and dates.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        To confirm idempotency, analyze the same files again: previously imported rows should be counted as{' '}
        <em>Atualizar</em>/existing with zero new rows for unchanged data. History summaries and the exported error CSV are
        available from the same screen.
      </p>

      <h2 id="troubleshooting">Troubleshooting</h2>
      <div className="docs-table-wrap">
        <table className="docs-table">
          <thead>
            <tr>
              <th>Message or symptom</th>
              <th>Cause and fix</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>Aspas não fechadas</code>
              </td>
              <td>
                A quoted cell opened on the reported line and never closed, so the rest of the file was read as one field.
                Close the quote or remove the stray quote and re-analyze.
              </td>
            </tr>
            <tr>
              <td>
                <code>Chave duplicada no arquivo</code> / <code>Chave duplicada com dados diferentes</code>
              </td>
              <td>
                The same stable key appears twice with conflicting values. Identical duplicates are merged; keep one
                header for quotes/orders and make repeated header rows agree, or split the keys.
              </td>
            </tr>
            <tr>
              <td>
                <code>Cliente não encontrado</code>, <code>Empresa não encontrada</code>,{' '}
                <code>Proposta de origem não encontrada</code>, <code>Fatura não encontrada</code>
              </td>
              <td>
                A reference points to a row that is missing or not imported yet. Import customers, contacts, products,
                quotes, and invoices first; check ID/code/name columns and the mapping panel.
              </td>
            </tr>
            <tr>
              <td>
                <code>Valor inválido</code> / <code>Valor vazio</code> / <code>Total negativo (nota de crédito não suportada)</code>
              </td>
              <td>
                Use <code>1.234,56</code> or <code>1234.56</code> and map the gross total column (for invoices, usually{' '}
                <code>Total</code>, not <code>Total (sem imposto)</code>). Credit notes are not imported.
              </td>
            </tr>
            <tr>
              <td>
                <code>Formato de data não reconhecido</code> / <code>Data inválida</code>
              </td>
              <td>
                Use <code>DD/MM/YYYY</code> or ISO <code>YYYY-MM-DD</code> and check impossible dates such as 31/02.
              </td>
            </tr>
            <tr>
              <td>
                <code>Status não reconhecido</code> / <code>Rascunho não suportado</code> /{' '}
                <code>Conta cancelada não suportada</code>
              </td>
              <td>
                Dolibarr status labels/numbers are mapped for quotes, orders, invoices, suppliers, and supplier bills.
                Remove draft or cancelled supplier bills and re-check unmapped status labels.
              </td>
            </tr>
            <tr>
              <td>
                <code>Pagamento em fatura rascunho</code>
              </td>
              <td>
                A payment row targets an invoice with draft status. Validate/issue the invoice first, or remove the payment
                until the invoice is open or paid.
              </td>
            </tr>
            <tr>
              <td>
                <code>Saldo inicial: importação rejeitada</code> /{' '}
                <code>saldo já importado com outra quantidade</code>
              </td>
              <td>
                The opening-stock reference already exists with different item, location, or quantity. Keep the existing
                balance, use a new <code>Ref.</code> for a new adjustment, or ensure the location exists and the quantity is
                positive.
              </td>
            </tr>
            <tr>
              <td>
                <code>Estoque: …</code> errors after products import
              </td>
              <td>
                Sales products were saved, but the Inventory item batch failed or reported row errors. Fix the listed rows
                and re-import; Inventory item mode controls whether existing SKUs are skipped or updated.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Manifest and cross-app manifest details for the apps that receive this data are covered in{' '}
        <Link to="/docs/cross-app">Cross-app sharing</Link>.
      </p>

      <DocPager />
    </article>
  );
}

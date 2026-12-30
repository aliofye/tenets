export const FILES = ['cart', 'refunds', 'invoices', 'admin', 'emails', 'reports', 'checkout', 'signup'];

/** Where a failure can go, by the code that sends it there. */
export const ENDS = [
  {
    tab: 'Swallow it',
    code: 'try {\n  await pay(order);\n} catch {}',
    good: false,
    loud: 'Nobody knows',
    plain: 'A customer finds it, weeks later.',
    path: [330, 450, 450],
    down: [92, 200, 380],
  },
  {
    tab: 'Log it',
    code: "try {\n  await pay(order);\n} catch (error) {\n  log.error('Payment failed', { order, error });\n}",
    good: true,
    loud: 'It is written down',
    plain: 'Right when nobody is waiting.',
    path: [330, 470, 610],
    down: [92, 60, 174],
  },
  {
    tab: 'Tell the person',
    code: "try {\n  await pay(order);\n} catch (error) {\n  return refused('Card refused', error);\n}",
    good: true,
    loud: 'They can fix it',
    plain: 'Said where they look, with what to do next.',
    path: [330, 560, 787],
    down: [92, 10, 134],
  },
];

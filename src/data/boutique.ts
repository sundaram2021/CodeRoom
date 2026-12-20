import type { Kind, Shape, Part, Room, Position, Link } from '../graph/types'
import files from './boutique-files.json'

const nodes: Part[] = []
function part(
  id: string,
  name: string,
  kind: Kind,
  shape: Shape,
  language: string,
  file: string,
  at: Position,
  description: string,
) {
  const folder = 'src/' + file.split('/')[0] + '/'
  nodes.push({
    id,
    name,
    kind,
    shape,
    language,
    at,
    description,
    file: 'src/' + file,
    files: files.filter(f => f.startsWith(folder)),
  })
}
part(
  'web',
  'Frontend',
  'client',
  'terminal',
  'Go',
  'frontend/main.go',
  [-3.05, -0.32],
  'Serves the storefront over HTTP. It assembles product, cart and checkout views from downstream calls.',
)
part(
  'checkout',
  'Checkout',
  'service',
  'core',
  'Go',
  'checkoutservice/main.go',
  [1.7, 1.35],
  'Coordinates an order. It reads the cart, gets prices, charges the card, arranges shipping and sends confirmation.',
)
part(
  'cart',
  'Cart',
  'service',
  'stack',
  'C#',
  'cartservice/src/Startup.cs',
  [1, -2.15],
  'Manages cart items for each shopper. The configured Redis store can be replaced with other backends.',
)
part(
  'catalog',
  'Product catalog',
  'service',
  'tower',
  'Go',
  'productcatalogservice/server.go',
  [-2.4, -4.05],
  'Provides the product list, search and product details from a local catalog.',
)
part(
  'payment',
  'Payment',
  'service',
  'vault',
  'Node.js',
  'paymentservice/server.js',
  [6.38, 1.05],
  'Simulates credit card charges for checkout. No real payments are processed.',
)
part(
  'shipping',
  'Shipping',
  'service',
  'box',
  'Go',
  'shippingservice/main.go',
  [4.64, -0.88],
  'Produces shipping quotes and simulated tracking identifiers for orders.',
)
part(
  'currency',
  'Currency',
  'service',
  'chip',
  'Node.js',
  'currencyservice/server.js',
  [-1.5, 2.35],
  'Lists supported currencies and converts prices between them.',
)
part(
  'email',
  'Email',
  'service',
  'mail',
  'Python',
  'emailservice/email_server.py',
  [4.13, 3.55],
  'Receives order confirmations and renders email templates for customers.',
)
part(
  'recommend',
  'Recommendations',
  'service',
  'antenna',
  'Python',
  'recommendationservice/recommendation_server.py',
  [-5.85, -2.38],
  'Fetches the catalog and chooses products for the shopper to discover.',
)
part(
  'ads',
  'Ad service',
  'service',
  'stack',
  'Java',
  'adservice/src/main/java/hipstershop/AdService.java',
  [-6.38, 1.22],
  'Returns advertisements selected using contextual keys supplied by the storefront.',
)
part(
  'assistant',
  'Assistant',
  'service',
  'bot',
  'Python',
  'shoppingassistantservice/shoppingassistantservice.py',
  [-4.25, 3.65],
  'Optional shopping assistant reached through the storefront when the feature is enabled.',
)
part(
  'redis',
  'Redis',
  'data',
  'cache',
  'Redis',
  'cartservice/src/Startup.cs',
  [4.22, -3.44],
  'Stores cart state when REDIS_ADDR is configured. The source link points to the storage selection logic.',
)
const edges: Link[] = []
function connect(from: string, line: number, ids: string[]) {
  ids.forEach((to, i) =>
    edges.push({
      from,
      to,
      line: line + i,
      path: nodes.find(p => p.id === from)!.file,
      proof:
        to === 'redis' ? 'REDIS_ADDR' : to === 'assistant' ? 'Optional HTTP endpoint' : 'gRPC service address',
    }),
  )
}
connect('web', 132, ['catalog', 'currency', 'cart', 'recommend', 'checkout', 'shipping', 'ads', 'assistant'])
connect('checkout', 111, ['shipping', 'catalog', 'cart', 'currency', 'email', 'payment'])
connect('cart', 29, ['redis'])
connect('recommend', 131, ['catalog'])
export const boutique: Room = {
  repo: 'GoogleCloudPlatform/microservices-demo',
  branch: 'main',
  sha: 'a90a1c8ae12a847ede134c2c2731e7af721cd437',
  nodes,
  edges,
  fileCount: files.length,
  note: 'Curated Online Boutique snapshot. Includes optional dependencies. Load generator and telemetry omitted.',
}

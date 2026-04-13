import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Product, type ProductDocument } from './product.schema';
import { createLogger } from '../logger';

@Injectable()
export class ProductService implements OnModuleInit {
  private readonly logger = createLogger(ProductService.name);
  private resetRunning = false;
  private readonly productCategoriesByPrefix = [
    { prefix: 'IPHONE-15', category: 'IPhone 15' },
    { prefix: 'IPHONE-16', category: 'IPhone 16' },
    { prefix: 'IPHONE-17', category: 'IPhone 17' },
    { prefix: 'IPHONE-18', category: 'IPhone 18' },
  ] as const;

  constructor(
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
  ) { }

  async onModuleInit() {
    const count = await this.productModel.countDocuments();
    if (count > 0) {
      await this.backfillCategories();
      return;
    }

    this.logger.debug({ event: 'product.seed.start' });

    await this.productModel.insertMany([
      // iPhone 15
      {
        sku: 'IPHONE-15',
        name: 'iPhone 15',
        category: 'IPhone 15',
        description: 'La línea de iPhone 15 representa una base muy sólida dentro del ecosistema Apple, con un diseño moderno que introduce la isla dinámica en toda la gama, lo que hace que la interacción con notificaciones y apps sea más visual e integrada. La pantalla es clara, con buen brillo y colores equilibrados, ideal para uso diario como redes sociales, navegación y consumo de contenido. No busca ser la más avanzada, pero sí consistente y agradable. El rendimiento es rápido y estable para prácticamente cualquier tarea cotidiana, con buena respuesta en multitarea y aplicaciones exigentes, aunque sin el enfoque fuerte en inteligencia artificial de generaciones posteriores. Las cámaras cumplen muy bien en fotografía general, con imágenes nítidas y naturales. Los modelos Pro elevan la experiencia con mejores lentes, zoom y más control para usuarios que buscan algo más profesional. La batería acompaña bien el uso diario, sin destacar demasiado, pero con suficiente autonomía para un día típico. Es una línea confiable, equilibrada y todavía muy vigente.',
        price: 750,
        currency: 'USD',
        stock: 25,
        tags: ['iphone', 'apple', '15'],
      },
      {
        sku: 'IPHONE-15-PLUS',
        name: 'iPhone 15 Plus',
        category: 'IPhone 15',
        description: 'La línea de iPhone 15 representa una base muy sólida dentro del ecosistema Apple, con un diseño moderno que introduce la isla dinámica en toda la gama, lo que hace que la interacción con notificaciones y apps sea más visual e integrada. La pantalla es clara, con buen brillo y colores equilibrados, ideal para uso diario como redes sociales, navegación y consumo de contenido. No busca ser la más avanzada, pero sí consistente y agradable. El rendimiento es rápido y estable para prácticamente cualquier tarea cotidiana, con buena respuesta en multitarea y aplicaciones exigentes, aunque sin el enfoque fuerte en inteligencia artificial de generaciones posteriores. Las cámaras cumplen muy bien en fotografía general, con imágenes nítidas y naturales. Los modelos Pro elevan la experiencia con mejores lentes, zoom y más control para usuarios que buscan algo más profesional. La batería acompaña bien el uso diario, sin destacar demasiado, pero con suficiente autonomía para un día típico. Es una línea confiable, equilibrada y todavía muy vigente.',
        price: 850,
        currency: 'USD',
        stock: 20,
        tags: ['iphone', 'apple', '15', 'plus'],
      },
      {
        sku: 'IPHONE-15-PRO',
        name: 'iPhone 15 Pro',
        category: 'IPhone 15',
        description: 'La línea de iPhone 15 representa una base muy sólida dentro del ecosistema Apple, con un diseño moderno que introduce la isla dinámica en toda la gama, lo que hace que la interacción con notificaciones y apps sea más visual e integrada. La pantalla es clara, con buen brillo y colores equilibrados, ideal para uso diario como redes sociales, navegación y consumo de contenido. No busca ser la más avanzada, pero sí consistente y agradable. El rendimiento es rápido y estable para prácticamente cualquier tarea cotidiana, con buena respuesta en multitarea y aplicaciones exigentes, aunque sin el enfoque fuerte en inteligencia artificial de generaciones posteriores. Las cámaras cumplen muy bien en fotografía general, con imágenes nítidas y naturales. Los modelos Pro elevan la experiencia con mejores lentes, zoom y más control para usuarios que buscan algo más profesional. La batería acompaña bien el uso diario, sin destacar demasiado, pero con suficiente autonomía para un día típico. Es una línea confiable, equilibrada y todavía muy vigente.',
        price: 950,
        currency: 'USD',
        stock: 15,
        tags: ['iphone', 'apple', '15', 'pro'],
      },
      {
        sku: 'IPHONE-15-PRO-MAX',
        name: 'iPhone 15 Pro Max',
        category: 'IPhone 15',
        description: 'La línea de iPhone 15 representa una base muy sólida dentro del ecosistema Apple, con un diseño moderno que introduce la isla dinámica en toda la gama, lo que hace que la interacción con notificaciones y apps sea más visual e integrada. La pantalla es clara, con buen brillo y colores equilibrados, ideal para uso diario como redes sociales, navegación y consumo de contenido. No busca ser la más avanzada, pero sí consistente y agradable. El rendimiento es rápido y estable para prácticamente cualquier tarea cotidiana, con buena respuesta en multitarea y aplicaciones exigentes, aunque sin el enfoque fuerte en inteligencia artificial de generaciones posteriores. Las cámaras cumplen muy bien en fotografía general, con imágenes nítidas y naturales. Los modelos Pro elevan la experiencia con mejores lentes, zoom y más control para usuarios que buscan algo más profesional. La batería acompaña bien el uso diario, sin destacar demasiado, pero con suficiente autonomía para un día típico. Es una línea confiable, equilibrada y todavía muy vigente.',
        price: 1100,
        currency: 'USD',
        stock: 10,
        tags: ['iphone', 'apple', '15', 'pro max'],
      },
      // iPhone 16
      {
        sku: 'IPHONE-16',
        name: 'iPhone 16',
        category: 'IPhone 16',
        description: 'La línea de iPhone 16 mantiene un diseño moderno con bordes planos, materiales premium y una sensación sólida en mano. Los modelos base están pensados para un uso diario fluido, con excelente rendimiento en apps, redes sociales y consumo de contenido, mientras que los modelos Pro apuntan a usuarios más exigentes. La pantalla es brillante, nítida y muy cómoda para ver videos o navegar, con buen manejo del color. En los modelos Pro, la experiencia es más fluida gracias a una tasa de refresco más alta, lo que hace que todo se sienta más rápido y suave. Las cámaras ofrecen resultados consistentes, con fotos claras, buen rango dinámico y colores naturales. En los Pro, se suma mayor versatilidad con zoom más potente y mejor rendimiento en condiciones de poca luz, lo que los vuelve ideales para contenido más profesional. La batería acompaña bien una jornada completa de uso normal, y el sistema es estable, rápido y optimizado, con una fuerte integración entre hardware y software. Es un equipo confiable, equilibrado y fácil de usar.',
        price: 900,
        currency: 'USD',
        stock: 30,
        tags: ['iphone', 'apple', '16'],
      },
      {
        sku: 'IPHONE-16-PLUS',
        name: 'iPhone 16 Plus',
        category: 'IPhone 16',
        description: 'La línea de iPhone 16 mantiene un diseño moderno con bordes planos, materiales premium y una sensación sólida en mano. Los modelos base están pensados para un uso diario fluido, con excelente rendimiento en apps, redes sociales y consumo de contenido, mientras que los modelos Pro apuntan a usuarios más exigentes. La pantalla es brillante, nítida y muy cómoda para ver videos o navegar, con buen manejo del color. En los modelos Pro, la experiencia es más fluida gracias a una tasa de refresco más alta, lo que hace que todo se sienta más rápido y suave. Las cámaras ofrecen resultados consistentes, con fotos claras, buen rango dinámico y colores naturales. En los Pro, se suma mayor versatilidad con zoom más potente y mejor rendimiento en condiciones de poca luz, lo que los vuelve ideales para contenido más profesional. La batería acompaña bien una jornada completa de uso normal, y el sistema es estable, rápido y optimizado, con una fuerte integración entre hardware y software. Es un equipo confiable, equilibrado y fácil de usar.',
        price: 1050,
        currency: 'USD',
        stock: 25,
        tags: ['iphone', 'apple', '16', 'plus'],
      },
      {
        sku: 'IPHONE-16-PRO',
        name: 'iPhone 16 Pro',
        category: 'IPhone 16',
        description: 'La línea de iPhone 16 mantiene un diseño moderno con bordes planos, materiales premium y una sensación sólida en mano. Los modelos base están pensados para un uso diario fluido, con excelente rendimiento en apps, redes sociales y consumo de contenido, mientras que los modelos Pro apuntan a usuarios más exigentes. La pantalla es brillante, nítida y muy cómoda para ver videos o navegar, con buen manejo del color. En los modelos Pro, la experiencia es más fluida gracias a una tasa de refresco más alta, lo que hace que todo se sienta más rápido y suave. Las cámaras ofrecen resultados consistentes, con fotos claras, buen rango dinámico y colores naturales. En los Pro, se suma mayor versatilidad con zoom más potente y mejor rendimiento en condiciones de poca luz, lo que los vuelve ideales para contenido más profesional. La batería acompaña bien una jornada completa de uso normal, y el sistema es estable, rápido y optimizado, con una fuerte integración entre hardware y software. Es un equipo confiable, equilibrado y fácil de usar.',
        price: 1200,
        currency: 'USD',
        stock: 20,
        tags: ['iphone', 'apple', '16', 'pro'],
      },
      {
        sku: 'IPHONE-16-PRO-MAX',
        name: 'iPhone 16 Pro Max',
        category: 'IPhone 16',
        description: 'La línea de iPhone 16 mantiene un diseño moderno con bordes planos, materiales premium y una sensación sólida en mano. Los modelos base están pensados para un uso diario fluido, con excelente rendimiento en apps, redes sociales y consumo de contenido, mientras que los modelos Pro apuntan a usuarios más exigentes. La pantalla es brillante, nítida y muy cómoda para ver videos o navegar, con buen manejo del color. En los modelos Pro, la experiencia es más fluida gracias a una tasa de refresco más alta, lo que hace que todo se sienta más rápido y suave. Las cámaras ofrecen resultados consistentes, con fotos claras, buen rango dinámico y colores naturales. En los Pro, se suma mayor versatilidad con zoom más potente y mejor rendimiento en condiciones de poca luz, lo que los vuelve ideales para contenido más profesional. La batería acompaña bien una jornada completa de uso normal, y el sistema es estable, rápido y optimizado, con una fuerte integración entre hardware y software. Es un equipo confiable, equilibrado y fácil de usar.',
        price: 1400,
        currency: 'USD',
        stock: 15,
        tags: ['iphone', 'apple', '16', 'pro max'],
      },
      // iPhone 17
      {
        sku: 'IPHONE-17',
        name: 'iPhone 17',
        category: 'IPhone 17',
        description: 'La línea de iPhone 17 evoluciona sobre la anterior con un enfoque en mayor eficiencia, mejor rendimiento sostenido y una experiencia más inteligente. El diseño se mantiene refinado, pero con detalles más pulidos y una sensación más ligera o estilizada según el modelo. La pantalla mejora en brillo y eficiencia, permitiendo un uso más cómodo en exteriores y menor consumo energético. En los modelos Pro, la fluidez se percibe aún más natural, especialmente en animaciones y desplazamientos. Las cámaras avanzan en procesamiento, logrando fotos más detalladas y con mejor interpretación de la escena. Se nota especialmente en retratos, video y situaciones complejas de iluminación. Los modelos Pro apuntan a creadores de contenido con herramientas más completas y mayor control. El rendimiento general es más estable incluso bajo carga, pensado para multitarea, apps exigentes y funciones de inteligencia artificial. La batería mejora ligeramente, priorizando duración sin sacrificar potencia.',
        price: 850,
        currency: 'USD',
        stock: 40,
        tags: ['iphone', 'apple', '17'],
      },
      {
        sku: 'IPHONE-17-PLUS',
        name: 'iPhone 17 Plus',
        category: 'IPhone 17',
        description: 'La línea de iPhone 17 evoluciona sobre la anterior con un enfoque en mayor eficiencia, mejor rendimiento sostenido y una experiencia más inteligente. El diseño se mantiene refinado, pero con detalles más pulidos y una sensación más ligera o estilizada según el modelo. La pantalla mejora en brillo y eficiencia, permitiendo un uso más cómodo en exteriores y menor consumo energético. En los modelos Pro, la fluidez se percibe aún más natural, especialmente en animaciones y desplazamientos. Las cámaras avanzan en procesamiento, logrando fotos más detalladas y con mejor interpretación de la escena. Se nota especialmente en retratos, video y situaciones complejas de iluminación. Los modelos Pro apuntan a creadores de contenido con herramientas más completas y mayor control. El rendimiento general es más estable incluso bajo carga, pensado para multitarea, apps exigentes y funciones de inteligencia artificial. La batería mejora ligeramente, priorizando duración sin sacrificar potencia.',
        price: 950,
        currency: 'USD',
        stock: 35,
        tags: ['iphone', 'apple', '17', 'plus'],
      },
      {
        sku: 'IPHONE-17-PRO',
        name: 'iPhone 17 Pro',
        category: 'IPhone 17',
        description: 'La línea de iPhone 17 evoluciona sobre la anterior con un enfoque en mayor eficiencia, mejor rendimiento sostenido y una experiencia más inteligente. El diseño se mantiene refinado, pero con detalles más pulidos y una sensación más ligera o estilizada según el modelo. La pantalla mejora en brillo y eficiencia, permitiendo un uso más cómodo en exteriores y menor consumo energético. En los modelos Pro, la fluidez se percibe aún más natural, especialmente en animaciones y desplazamientos. Las cámaras avanzan en procesamiento, logrando fotos más detalladas y con mejor interpretación de la escena. Se nota especialmente en retratos, video y situaciones complejas de iluminación. Los modelos Pro apuntan a creadores de contenido con herramientas más completas y mayor control. El rendimiento general es más estable incluso bajo carga, pensado para multitarea, apps exigentes y funciones de inteligencia artificial. La batería mejora ligeramente, priorizando duración sin sacrificar potencia.',
        price: 1150,
        currency: 'USD',
        stock: 25,
        tags: ['iphone', 'apple', '17', 'pro'],
      },
      {
        sku: 'IPHONE-17-PRO-MAX',
        name: 'iPhone 17 Pro Max',
        category: 'IPhone 17',
        description: 'La línea de iPhone 17 evoluciona sobre la anterior con un enfoque en mayor eficiencia, mejor rendimiento sostenido y una experiencia más inteligente. El diseño se mantiene refinado, pero con detalles más pulidos y una sensación más ligera o estilizada según el modelo. La pantalla mejora en brillo y eficiencia, permitiendo un uso más cómodo en exteriores y menor consumo energético. En los modelos Pro, la fluidez se percibe aún más natural, especialmente en animaciones y desplazamientos. Las cámaras avanzan en procesamiento, logrando fotos más detalladas y con mejor interpretación de la escena. Se nota especialmente en retratos, video y situaciones complejas de iluminación. Los modelos Pro apuntan a creadores de contenido con herramientas más completas y mayor control. El rendimiento general es más estable incluso bajo carga, pensado para multitarea, apps exigentes y funciones de inteligencia artificial. La batería mejora ligeramente, priorizando duración sin sacrificar potencia.',
        price: 1250,
        currency: 'USD',
        stock: 20,
        tags: ['iphone', 'apple', '17', 'pro max'],
      },
      // iPhone 18
      {
        sku: 'IPHONE-18',
        name: 'iPhone 18',
        category: 'IPhone 18',
        description: 'La línea de iPhone 18 representa un salto más marcado hacia una experiencia centrada en inteligencia artificial y personalización. El diseño tiende a ser más limpio, con menos interrupciones visuales y una integración más profunda entre pantalla y sistema. La pantalla es más inmersiva, con mejor aprovechamiento del espacio y una calidad visual que prioriza claridad, brillo y eficiencia. Todo se siente más natural e inmediato al interactuar. Las cámaras están fuertemente potenciadas por software, logrando resultados más inteligentes que dependen menos del hardware puro y más del procesamiento en tiempo real. La fotografía y el video se adaptan automáticamente al contexto, con resultados más consistentes. El rendimiento se enfoca en tareas avanzadas, automatización y uso de IA en segundo plano, haciendo que el dispositivo anticipe acciones o mejore la productividad del usuario. La batería acompaña este enfoque con optimizaciones que buscan equilibrio entre potencia y autonomía.',
        price: 950,
        currency: 'USD',
        stock: 50,
        tags: ['iphone', 'apple', '18'],
      },
      {
        sku: 'IPHONE-18-PLUS',
        name: 'iPhone 18 Plus',
        category: 'IPhone 18',
        description: 'La línea de iPhone 18 representa un salto más marcado hacia una experiencia centrada en inteligencia artificial y personalización. El diseño tiende a ser más limpio, con menos interrupciones visuales y una integración más profunda entre pantalla y sistema. La pantalla es más inmersiva, con mejor aprovechamiento del espacio y una calidad visual que prioriza claridad, brillo y eficiencia. Todo se siente más natural e inmediato al interactuar. Las cámaras están fuertemente potenciadas por software, logrando resultados más inteligentes que dependen menos del hardware puro y más del procesamiento en tiempo real. La fotografía y el video se adaptan automáticamente al contexto, con resultados más consistentes. El rendimiento se enfoca en tareas avanzadas, automatización y uso de IA en segundo plano, haciendo que el dispositivo anticipe acciones o mejore la productividad del usuario. La batería acompaña este enfoque con optimizaciones que buscan equilibrio entre potencia y autonomía.',
        price: 1050,
        currency: 'USD',
        stock: 40,
        tags: ['iphone', 'apple', '18', 'plus'],
      },
      {
        sku: 'IPHONE-18-PRO',
        name: 'iPhone 18 Pro',
        category: 'IPhone 18',
        description: 'La línea de iPhone 18 representa un salto más marcado hacia una experiencia centrada en inteligencia artificial y personalización. El diseño tiende a ser más limpio, con menos interrupciones visuales y una integración más profunda entre pantalla y sistema. La pantalla es más inmersiva, con mejor aprovechamiento del espacio y una calidad visual que prioriza claridad, brillo y eficiencia. Todo se siente más natural e inmediato al interactuar. Las cámaras están fuertemente potenciadas por software, logrando resultados más inteligentes que dependen menos del hardware puro y más del procesamiento en tiempo real. La fotografía y el video se adaptan automáticamente al contexto, con resultados más consistentes. El rendimiento se enfoca en tareas avanzadas, automatización y uso de IA en segundo plano, haciendo que el dispositivo anticipe acciones o mejore la productividad del usuario. La batería acompaña este enfoque con optimizaciones que buscan equilibrio entre potencia y autonomía.',
        price: 1200,
        currency: 'USD',
        stock: 30,
        tags: ['iphone', 'apple', '18', 'pro'],
      },
      {
        sku: 'IPHONE-18-PRO-MAX',
        name: 'iPhone 18 Pro Max',
        category: 'IPhone 18',
        description: 'La línea de iPhone 18 representa un salto más marcado hacia una experiencia centrada en inteligencia artificial y personalización. El diseño tiende a ser más limpio, con menos interrupciones visuales y una integración más profunda entre pantalla y sistema. La pantalla es más inmersiva, con mejor aprovechamiento del espacio y una calidad visual que prioriza claridad, brillo y eficiencia. Todo se siente más natural e inmediato al interactuar. Las cámaras están fuertemente potenciadas por software, logrando resultados más inteligentes que dependen menos del hardware puro y más del procesamiento en tiempo real. La fotografía y el video se adaptan automáticamente al contexto, con resultados más consistentes. El rendimiento se enfoca en tareas avanzadas, automatización y uso de IA en segundo plano, haciendo que el dispositivo anticipe acciones o mejore la productividad del usuario. La batería acompaña este enfoque con optimizaciones que buscan equilibrio entre potencia y autonomía.',
        price: 1350,
        currency: 'USD',
        stock: 20,
        tags: ['iphone', 'apple', '18', 'pro max'],
      },
    ]);

    this.logger.debug({ event: 'product.seed.done' });
  }

  async resetDemoData() {
    if (this.resetRunning) {
      this.logger.warn({ event: 'product.reset.skip', reason: 'already_running' });
      return;
    }

    this.resetRunning = true;
    this.logger.debug({ event: 'product.reset.start' });
    try {
      await this.productModel.deleteMany({});
      await this.onModuleInit();
      this.logger.debug({ event: 'product.reset.done' });
    } finally {
      this.resetRunning = false;
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async handleHourlyReset() {
    await this.resetDemoData();
  }

  private async backfillCategories() {
    const operations = this.productCategoriesByPrefix.map(({ prefix, category }) =>
      this.productModel.updateMany(
        { sku: new RegExp(`^${prefix}`), category: { $exists: false } },
        { $set: { category } },
      ),
    );

    await Promise.all(operations);
  }

  async list() {
    return this.productModel.find().sort({ name: 1 }).lean();
  }

  async getBySku(sku: string) {
    return this.productModel.findOne({ sku }).lean();
  }

  async search(query: string) {
    const q = (query ?? '').trim();
    if (!q) return this.list();

    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');

    return this.productModel
      .find({
        $or: [{ name: regex }, { sku: regex }, { tags: regex }],
      })
      .sort({ name: 1 })
      .limit(10)
      .lean();
  }
}

const Vue = globalThis.Vue
const echarts = globalThis.echarts

const browserMap = new Map([
            ['Chrome', 'conic-gradient(from 90deg, #EF3F36 0%, #EF3F36 33.3%,  #FCD900 33.3%, #FCD900 66.7%, #5AB055 66.7%, #5AB055 100%)'],
            ['Edge', 'conic-gradient(from 180deg, #35C1F1 0%, #34C1ED 11%,  #2FC2DF 23%,  #2BC3D2 32%, #36C752 67%, #0C59A4 81%, #114A8B 100%)'],
            ['Safari', 'radial-gradient(circle, rgba(6, 194, 231, 1) 0%, rgba(13, 184, 236, 1) 25%, rgba(18, 174, 241, 1) 50%, rgba(31, 134, 249, 1) 75%, rgba(16, 125, 221, 1) 100%)'],
            ['Firefox', 'linear-gradient(90deg, rgba(196, 36, 130, 0.5) 0%, rgba(255, 39, 45, 0.5) 47%, rgba(255, 44, 44, 0.51) 49%, rgba(255, 122, 26, 0.72) 68%,rgba(255, 178, 13, 0.87) 83%,rgba(255, 214, 5, 0.96) 94%, #FFE302 100%)'],
            ['Opera', 'linear-gradient(to bottom, #ff1b2d 0%, #ff1b2d 30%, #ff1b2d 61.4%, #a70014 100%)']
        ])
        const iconMap = new Map([
            ['Chrome', 'Chrome.svg'],
            ['Edge', 'Edge.svg'],
            ['Safari', 'Safari.svg'],
            ['Firefox', 'Firefox.svg'],
            ['Opera', 'Opera.svg'],
            ['360 Safe Browser', '360.png'],
            ['IE', 'IE.svg'],
            ['Yandex Browser', 'Yandex.svg'],
            ['QQ Browser', 'QQ.png'],
            ['Mozilla', 'Mozilla.svg'],
            ['Coc Coc', 'CocCoc.svg'],
            ['Chromium', 'Chromium.svg'],
            ['UC Browser', 'UC.svg'],
            ['Edge Legacy', 'EdgeLegacy.svg'],
            ['Sogou Explorer', 'Sogou.png'],
            ['Maxthon', 'Maxthon.png'],
            ['Pale Moon', 'PaleMoon.png'],
            ['Whale Browser', 'Whale.webp.png'],
            ['Instabridge', 'Instabridge.png'],
            ['Samsung Internet', 'SamsungInternet.svg'],
            ['KaiOS', 'KaiOS.svg'],
            ['Puffin', 'Puffin.png'],
            ['Android', 'Android.png']
        ])
        Vue.createApp({
            data() {
                const lastMonth = new Date()
                lastMonth.setDate(1)
                lastMonth.setMonth(lastMonth.getMonth() - 1)
                const firstMonth = new Date(lastMonth)
                firstMonth.setFullYear(firstMonth.getFullYear() - 1)
                const formatMonth = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

                return {
                    device: 'combined',
                    region: 'ww',
                    fromMonthYear: formatMonth(firstMonth),
                    toMonthYear: formatMonth(lastMonth),
                    dataArr: [],
                    chartTitle: '浏览器市场份额',
                    statusMessage: '正在获取 StatCounter 数据…',
                    errorMessage: '',
                    loading: false,
                    resizeHandler: null
                }
            },
            methods: {
                parseChartData(xml) {
                    const document = new DOMParser().parseFromString(xml, 'application/xml')
                    if (document.querySelector('parsererror')) {
                        throw new Error('接口返回了无法解析的图表数据。')
                    }

                    return Array.from(document.querySelectorAll('chart > set'))
                        .map(item => {
                            const value = Number(item.getAttribute('value'))
                            const name = item.getAttribute('label')
                            if (!name || !Number.isFinite(value)) return null
                            return {
                                name,
                                value,
                                background: browserMap.get(name) || ''
                            }
                        })
                        .filter(Boolean)
                },
                async fetchMarketShare(device) {
                    const deviceNames = {
                        desktop: 'Desktop',
                        tablet: 'Tablet',
                        mobile: 'Mobile',
                        combined: 'Desktop & Mobile & Tablet & Console'
                    }
                    const regionNames = {
                        ww: 'Worldwide',
                        us: 'United States',
                        cn: 'China',
                        gb: 'United Kingdom',
                        jp: 'Japan'
                    }
                    const deviceName = deviceNames[device]
                    const regionName = regionNames[this.region]
                    if (!deviceName || !regionName) {
                        throw new Error('所选终端或地区无效。')
                    }
                    const isAllPlatforms = device === 'combined'
                    const chartTitle = `${isAllPlatforms ? '' : `${deviceName} `}Browser Market Share ${regionName}`

                    const params = new URLSearchParams({
                        bar: '1',
                        device: deviceName,
                        device_hidden: isAllPlatforms ? 'desktop+mobile+tablet+console' : device,
                        ...(isAllPlatforms ? { 'multi-device': 'true' } : {}),
                        statType_hidden: 'browser',
                        region_hidden: this.region,
                        granularity: 'monthly',
                        statType: 'Browser',
                        region: regionName,
                        fromInt: this.fromMonthYear.replace('-', ''),
                        toInt: this.toMonthYear.replace('-', ''),
                        fromMonthYear: this.fromMonthYear,
                        toMonthYear: this.toMonthYear,
                        hideCaption: 'true',
                        bottomLegend: 'true',
                        siteStyling: 'true',
                        siteChartMargins: 'true',
                        forceJson: 'true',
                        setChartTitle: chartTitle
                    })
                    const endpoint = isAllPlatforms
                        ? `https://gs.statcounter.com/chart.php?${params}`
                        : `https://gs.statcounter.com/browser-market-share/${device}/chart.php?${params}`
                    const response = await fetch(endpoint, {
                        headers: { Accept: 'application/json' }
                    })
                    if (!response.ok) {
                        throw new Error(`StatCounter 请求失败（HTTP ${response.status}）。`)
                    }

                    const result = await response.json()
                    if (typeof result.xml !== 'string') {
                        throw new Error('StatCounter 返回的数据格式不正确。')
                    }
                    const data = this.parseChartData(result.xml)
                    if (data.length === 0) {
                        throw new Error('所选条件没有可展示的数据。')
                    }

                    return {
                        data,
                        title: result.caption_part || chartTitle,
                        timeDescription: result.time_desc || `${this.fromMonthYear} 至 ${this.toMonthYear}`
                    }
                },
                async queryMarketShare() {
                    const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/
                    if (!monthPattern.test(this.fromMonthYear) || !monthPattern.test(this.toMonthYear)) {
                        this.errorMessage = '请选择有效的开始和结束月份。'
                        return
                    }
                    if (this.fromMonthYear > this.toMonthYear) {
                        this.errorMessage = '结束月份不能早于开始月份。'
                        return
                    }

                    this.loading = true
                    this.errorMessage = ''
                    this.statusMessage = '正在查询市场份额…'
                    try {
                        const result = await this.fetchMarketShare(this.device)
                        this.dataArr = result.data
                        this.chartTitle = result.title
                        this.statusMessage = `数据范围：${result.timeDescription}；共 ${result.data.length} 个浏览器项目。`
                        this.drawChart('#chart-container')
                        this.drawRoseChart('#rose-chart', result.data, { title: result.title })
                    } catch (error) {
                        console.error('查询浏览器市场份额失败：', error)
                        this.errorMessage = error instanceof Error ? error.message : '查询失败，请稍后重试。'
                    } finally {
                        this.loading = false
                    }
                },
                drawChart(selector) {
                    const element = document.querySelector(selector)
                    const myChart = echarts.getInstanceByDom(element) || echarts.init(element)
                    let data = [...this.dataArr].reverse()
                    let len = data.length
                    let xAxisData = data.map(item => item.name)
                    let seriesData = data.map(item => item.value)
                    let barLinearColors = [
                        new echarts.graphic.LinearGradient(0, 1, 1, 1, [
                            { offset: 0, color: "#EB3B5A" },
                            { offset: 1, color: "#FE9C5A" }
                        ]),
                        new echarts.graphic.LinearGradient(0, 1, 1, 1, [
                            { offset: 0, color: "#FA8231" },
                            { offset: 1, color: "#FFD14C" }
                        ]),
                        new echarts.graphic.LinearGradient(0, 1, 1, 1, [
                            { offset: 0, color: "#F7B731" },
                            { offset: 1, color: "#FFEE96" }
                        ]),
                        new echarts.graphic.LinearGradient(0, 1, 1, 1, [
                            { offset: 0, color: "#395CFE" },
                            { offset: 1, color: "#2EC7CF" }
                        ])
                    ]
                    function rankBarColor(cData) {
                        let tempData = []
                        cData.forEach((item, index) => {
                            let rank = len - index - 1
                            tempData.push({
                                value: item,
                                itemStyle: {
                                    color: rank > 3 ? barLinearColors[3] : barLinearColors[rank]
                                }
                            })
                        })
                        return tempData
                    }
                    var option = option = {
                        title: {
                            text: this.chartTitle,
                            textStyle:
                            {
                                fontSize: 24,
                                color: '#000',
                                lineHeight: 35,
                                fontWeight: 500
                            },
                        },
                        tooltip: {
                            trigger: 'axis',
                            axisPointer: {
                                type: 'shadow'
                            },
                            formatter(params) {
                                return `<div><span class="dot" style="background: ${data[params[0].dataIndex]['background']};"></span>${params[0].name}: ${params[0].value}%</div>`
                            }
                        },
                        legend: {},
                        grid: {
                            left: 160,
                            right: '4%',
                            bottom: '3%',
                            containLabel: true
                        },
                        xAxis: {
                            type: 'value',
                            boundaryGap: [0, 0.01],
                            axisLabel: {
                                formatter: '{value}%',
                                fontSize: 14,
                                fontWeight: 600
                            }
                        },
                        yAxis: {
                            type: 'category',
                            data: xAxisData,
                            axisLabel: {
                                show: true,
                                align: 'right',
                                color: '#333',
                                rich: {
                                    index: {
                                        color: '#9d9d9d',
                                        fontWeight: 'bold',
                                        fontStyle: 'italic',
                                    },
                                    index1: {
                                        color: '#ff4141',
                                        fontWeight: 'bold',
                                        fontSize: 16,
                                        fontStyle: 'italic',
                                    },
                                    index2: {
                                        color: '#ff891a',
                                        fontWeight: 'bold',
                                        fontSize: 16,
                                        fontStyle: 'italic'
                                    },
                                    index3: {
                                        color: '#ffb40f',
                                        fontWeight: 'bold',
                                        fontSize: 16,
                                        fontStyle: 'italic'
                                    },
                                    name: {
                                        width: 8 * 16,
                                        align: 'left',
                                        fontWeight: 600,
                                        textAlign: 'right'
                                    }
                                },
                                formatter: (name) => {
                                    let index = data.findIndex(item => item.name === name)
                                    let rank = len - index
                                    return [
                                        '{' + (rank > 3 ? 'index' : 'index' + rank) + '|' + rank + '}',
                                        '{name|' + name + '}'
                                    ].join(' ')
                                }
                            },
                        },
                        series: [
                            {
                                type: 'bar',
                                data: rankBarColor(seriesData),
                            }
                        ]
                    };
                    myChart.setOption(option, true)
                },
                drawRoseChart(selector, dataArr, config) {
                    const element = document.querySelector(selector)
                    const myChart = echarts.getInstanceByDom(element) || echarts.init(element)
                    let data = [...dataArr]
                    let path = 'image://' + new URL('./assets/browser/', location.href).href
                    let legendArr = data.map(item => {
                        return {
                            ...item,
                            icon: path + (iconMap.get(item.name) || 'index.png')
                        }
                    })
                    let source = [['Browser', 'percent', 'SQRT'], ...data.map(item => [item.name, item.value, item.value * 10])]
                    const isNarrowChart = element.clientWidth < 700
                    const roseTitle = isNarrowChart
                        ? config.title
                            .replace(' Market Share ', ' Market Share\n')
                            .replace(' from ', '\nfrom ')
                        : config.title
                    const titleLineCount = roseTitle.split('\n').length
                    const availableRadius = element.clientHeight * 0.6 - (20 + titleLineCount * 28 + 22)
                    const roseOuterRadius = Math.min(400, element.clientWidth * 0.4, availableRadius)
                    let option = {
                        dataset: {
                            source
                        },
                        toolbox: {
                            show: false, // false则不显示工具栏
                            feature: {
                                saveAsImage: { show: true, type: 'png' }
                            }
                        },
                        title: {
                            text: roseTitle,
                            // subtext: 'Use January 2023 data\n\n——by Xephyrus（Github account）\n\nDataSource: https://gs.statcounter.com/',
                            left: 'center',
                            top: 20,
                            textStyle:
                            {
                                fontSize: 24,
                                color: '#000',
                                lineHeight: 28,
                                fontWeight: 500
                            },
                        },
                        legend: {
                            height: 360,
                            x: '50%',//水平位置，[left|center|right|数字]
                            y: '200',//垂直位置，[top|center|bottom|数字]
                            align: 'left',//字在图例的左边或右边[left|right]
                            orient: 'vertical',//图例方向[horizontal/vertical]
                            icon: "circle",   //图例形状[circle\rect\roundRect\triangle\diamond\pin\arrow\none]
                            textStyle://图例文字
                            {
                                color: '#333',
                                fontSize: 14,
                                rich: {
                                    labelName: {
                                        fontSize: 16,
                                        fontWeight: 600,
                                    }
                                }
                            },
                            itemHeight: 24,
                            itemWidth: 24,
                            data: legendArr,
                            // legend 的解决思路可以通过在legend数组插入标题来完成
                            formatter: function (params) {
                                // console.log('图例参数', params)
                                for (var i = 0; i < legendArr.length; i++) {
                                    if (legendArr[i].name == params) {
                                        return `${params}: ${legendArr[i].value}%`;
                                    }
                                }
                            }
                        },
                        calculable: true,
                        series: [
                            {
                                name: '半径模式',
                                type: 'pie',
                                clockwise: false,
                                radius: [20, roseOuterRadius],
                                center: ['40%', '60%'],
                                roseType: 'area',
                                encode: {
                                    itemName: 'Browser',
                                    value: 'SQRT'
                                },
                                itemStyle: {
                                    color: function (params) {
                                        var colorList = [
                                            "#a71a4f", "#bc1540", "#c71b1b", "#d93824", "#ce4018", "#d15122", "#e7741b", "#e58b3d", "#e59524", "#dc9e31", "#da9c2d", "#d2b130", "#bbd337", "#8cc13f", "#67b52d", "#53b440", "#48af54", "#479c7f", "#48a698", "#57868c", "#5C76Ac"
                                        ];
                                        return colorList[params.dataIndex % colorList.length]
                                    },
                                },
                                label: {
                                    position: 'inside',
                                    fontFamily: 'Microsoft YaHei',
                                    color: '#FAFAFA',
                                    fontSize: 10,
                                    formatter: function (params) {
                                        if (params.data[1] > 1) { return params.data[0] + '\n' + params.data[1] + "%"; }
                                        else { return ""; }
                                    },
                                },

                            },
                            {
                                name: '透明圆圈',
                                type: 'pie',
                                radius: [10, 27],
                                center: ['40%', '60%'],
                                itemStyle: {
                                    color: 'rgba(250, 250, 250, 0.3)',
                                },
                                data: [
                                    { value: 10, name: '' }
                                ]
                            },
                            {
                                name: '透明圆圈',
                                type: 'pie',
                                radius: [10, 35],
                                center: ['40%', '60%'],
                                itemStyle: {
                                    color: 'rgba(250, 250, 250, 0.3)',
                                },
                                data: [
                                    { value: 10, name: '' }
                                ]
                            }
                        ]

                    };
                    myChart.setOption(option, true)
                },
                resizeCharts() {
                    ['#chart-container', '#rose-chart'].forEach(selector => {
                        const chart = echarts.getInstanceByDom(document.querySelector(selector))
                        if (chart) chart.resize()
                    })
                }
            },
            mounted() {
                this.resizeHandler = () => this.resizeCharts()
                window.addEventListener('resize', this.resizeHandler)
                this.queryMarketShare()
            },
            beforeUnmount() {
                window.removeEventListener('resize', this.resizeHandler)
                ['#chart-container', '#rose-chart'].forEach(selector => {
                    const chart = echarts.getInstanceByDom(document.querySelector(selector))
                    if (chart) chart.dispose()
                })
            },
        }).mount('#app')
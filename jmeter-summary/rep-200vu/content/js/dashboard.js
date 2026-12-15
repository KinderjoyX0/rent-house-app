/*
   Licensed to the Apache Software Foundation (ASF) under one or more
   contributor license agreements.  See the NOTICE file distributed with
   this work for additional information regarding copyright ownership.
   The ASF licenses this file to You under the Apache License, Version 2.0
   (the "License"); you may not use this file except in compliance with
   the License.  You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
var showControllersOnly = false;
var seriesFilter = "";
var filtersOnlySampleSeries = true;

/*
 * Add header in statistics table to group metrics by category
 * format
 *
 */
function summaryTableHeader(header) {
    var newRow = header.insertRow(-1);
    newRow.className = "tablesorter-no-sort";
    var cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Requests";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 3;
    cell.innerHTML = "Executions";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 7;
    cell.innerHTML = "Response Times (ms)";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Throughput";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 2;
    cell.innerHTML = "Network (KB/sec)";
    newRow.appendChild(cell);
}

/*
 * Populates the table identified by id parameter with the specified data and
 * format
 *
 */
function createTable(table, info, formatter, defaultSorts, seriesIndex, headerCreator) {
    var tableRef = table[0];

    // Create header and populate it with data.titles array
    var header = tableRef.createTHead();

    // Call callback is available
    if(headerCreator) {
        headerCreator(header);
    }

    var newRow = header.insertRow(-1);
    for (var index = 0; index < info.titles.length; index++) {
        var cell = document.createElement('th');
        cell.innerHTML = info.titles[index];
        newRow.appendChild(cell);
    }

    var tBody;

    // Create overall body if defined
    if(info.overall){
        tBody = document.createElement('tbody');
        tBody.className = "tablesorter-no-sort";
        tableRef.appendChild(tBody);
        var newRow = tBody.insertRow(-1);
        var data = info.overall.data;
        for(var index=0;index < data.length; index++){
            var cell = newRow.insertCell(-1);
            cell.innerHTML = formatter ? formatter(index, data[index]): data[index];
        }
    }

    // Create regular body
    tBody = document.createElement('tbody');
    tableRef.appendChild(tBody);

    var regexp;
    if(seriesFilter) {
        regexp = new RegExp(seriesFilter, 'i');
    }
    // Populate body with data.items array
    for(var index=0; index < info.items.length; index++){
        var item = info.items[index];
        if((!regexp || filtersOnlySampleSeries && !info.supportsControllersDiscrimination || regexp.test(item.data[seriesIndex]))
                &&
                (!showControllersOnly || !info.supportsControllersDiscrimination || item.isController)){
            if(item.data.length > 0) {
                var newRow = tBody.insertRow(-1);
                for(var col=0; col < item.data.length; col++){
                    var cell = newRow.insertCell(-1);
                    cell.innerHTML = formatter ? formatter(col, item.data[col]) : item.data[col];
                }
            }
        }
    }

    // Add support of columns sort
    table.tablesorter({sortList : defaultSorts});
}

$(document).ready(function() {

    // Customize table sorter default options
    $.extend( $.tablesorter.defaults, {
        theme: 'blue',
        cssInfoBlock: "tablesorter-no-sort",
        widthFixed: true,
        widgets: ['zebra']
    });

    var data = {"OkPercent": 1.2519893899204244, "KoPercent": 98.74801061007958};
    var dataset = [
        {
            "label" : "FAIL",
            "data" : data.KoPercent,
            "color" : "#FF6347"
        },
        {
            "label" : "PASS",
            "data" : data.OkPercent,
            "color" : "#9ACD32"
        }];
    $.plot($("#flot-requests-summary"), dataset, {
        series : {
            pie : {
                show : true,
                radius : 1,
                label : {
                    show : true,
                    radius : 3 / 4,
                    formatter : function(label, series) {
                        return '<div style="font-size:8pt;text-align:center;padding:2px;color:white;">'
                            + label
                            + '<br/>'
                            + Math.round10(series.percent, -2)
                            + '%</div>';
                    },
                    background : {
                        opacity : 0.5,
                        color : '#000'
                    }
                }
            }
        },
        legend : {
            show : true
        }
    });

    // Creates APDEX table
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.006232779605703127, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [0.011266094420600859, 500, 1500, "Skenario 4: Transaksi Lintas-Tabel (Booking ACID)"], "isController": true}, {"data": [0.00646900269541779, 500, 1500, "04_POST_Booking_ACID"], "isController": false}, {"data": [0.008514261387824606, 500, 1500, "Skenario 2: Pencarian & Filter Pembayaran (1M Baris)"], "isController": true}, {"data": [0.011414919033713831, 500, 1500, "Skenario 1: Login Multi-Role"], "isController": true}, {"data": [0.0, 500, 1500, "03_GET_Laporan_Ringkasan"], "isController": false}, {"data": [0.0064034151547491995, 500, 1500, "01_POST_Login"], "isController": false}, {"data": [0.004168893639764831, 500, 1500, "02_GET_Pembayaran_Paginasi"], "isController": false}, {"data": [0.0037776578521316784, 500, 1500, "Skenario 3: Laporan & Agregasi"], "isController": true}]}, function(index, item){
        switch(index){
            case 0:
                item = item.toFixed(3);
                break;
            case 1:
            case 2:
                item = formatDuration(item);
                break;
        }
        return item;
    }, [[0, 0]], 3);

    // Create statistics table
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 18850, 18614, 98.74801061007958, 673.3822281167147, 0, 60017, 448.0, 1133.9000000000015, 1579.4500000000007, 2450.980000000003, 113.52207507512934, 26.975043210657223, 30.270602741618337], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["Skenario 4: Transaksi Lintas-Tabel (Booking ACID)", 1864, 1842, 98.81974248927038, 278.3674892703865, 0, 2580, 119.5, 635.5, 982.5, 2188.0999999999976, 15.716297226882961, 3.9000828262143457, 5.102846391954673], "isController": true}, {"data": ["04_POST_Booking_ACID", 1855, 1842, 99.29919137466307, 278.835040431267, 7, 2580, 121.0, 633.8000000000002, 983.5999999999995, 2190.4400000000014, 15.730470472507717, 3.922539291726027, 5.132228304882806], "isController": false}, {"data": ["Skenario 2: Pencarian & Filter Pembayaran (1M Baris)", 9396, 9271, 98.6696466581524, 596.7471264367811, 0, 17102, 468.0, 1180.0, 1612.0, 2438.2400000000052, 76.77223257182077, 19.225757044195507, 21.821816809041735], "isController": true}, {"data": ["Skenario 1: Login Multi-Role", 3767, 3715, 98.61959118662065, 580.5253517387843, 0, 2736, 467.0, 1160.2000000000003, 1544.3999999999996, 2370.0, 31.3788536347658, 6.4591056959033395, 8.414923281326791], "isController": true}, {"data": ["03_GET_Laporan_Ringkasan", 3692, 3682, 99.72914409534128, 1032.5739436619715, 5, 60017, 469.0, 1224.800000000001, 1697.35, 2603.2800000000007, 22.41270457967073, 4.835065703007381, 4.310230349424506], "isController": false}, {"data": ["01_POST_Login", 3748, 3715, 99.11953041622199, 580.3633938100321, 8, 2736, 468.0, 1158.1, 1548.7499999999986, 2370.0, 31.392651037347875, 6.494703785775309, 8.46130047491017], "isController": false}, {"data": ["02_GET_Pembayaran_Paginasi", 9355, 9271, 99.10208444681989, 596.090219134152, 4, 17102, 468.0, 1166.0, 1614.5999999999967, 2441.520000000004, 76.85103796137321, 19.32983884797378, 21.93995281013563], "isController": false}, {"data": ["Skenario 3: Laporan & Agregasi", 3706, 3682, 99.35240151106314, 1032.9454937938474, 0, 60017, 468.0, 1230.3000000000002, 1695.2499999999982, 2602.089999999998, 22.39721515468341, 4.8134715872349165, 4.290980225664332], "isController": true}]}, function(index, item){
        switch(index){
            // Errors pct
            case 3:
                item = item.toFixed(2) + '%';
                break;
            // Mean
            case 4:
            // Mean
            case 7:
            // Median
            case 8:
            // Percentile 1
            case 9:
            // Percentile 2
            case 10:
            // Percentile 3
            case 11:
            // Throughput
            case 12:
            // Kbytes/s
            case 13:
            // Sent Kbytes/s
                item = item.toFixed(2);
                break;
        }
        return item;
    }, [[0, 0]], 0, summaryTableHeader);

    // Create error table
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": [{"data": ["422", 3, 0.0161169012571183, 0.015915119363395226], "isController": false}, {"data": ["500", 101, 0.5426023423229827, 0.5358090185676393], "isController": false}, {"data": ["500/Internal Server Error", 17350, 93.20941227033416, 92.04244031830238], "isController": false}, {"data": ["422/Unprocessable Entity", 1140, 6.124422477704953, 6.047745358090186], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 20, 0.10744600838078866, 0.10610079575596817], "isController": false}]}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 18850, 18614, "500/Internal Server Error", 17350, "422/Unprocessable Entity", 1140, "500", 101, "Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 20, "422", 3], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": ["Skenario 4: Transaksi Lintas-Tabel (Booking ACID)", 12, 3, "422", 3, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["04_POST_Booking_ACID", 1855, 1842, "422/Unprocessable Entity", 1140, "500/Internal Server Error", 702, "", "", "", "", "", ""], "isController": false}, {"data": ["Skenario 2: Pencarian & Filter Pembayaran (1M Baris)", 100, 56, "500", 56, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["Skenario 1: Login Multi-Role", 42, 23, "500", 23, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["03_GET_Laporan_Ringkasan", 3692, 3682, "500/Internal Server Error", 3662, "Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 20, "", "", "", "", "", ""], "isController": false}, {"data": ["01_POST_Login", 3748, 3715, "500/Internal Server Error", 3715, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["02_GET_Pembayaran_Paginasi", 9355, 9271, "500/Internal Server Error", 9271, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["Skenario 3: Laporan & Agregasi", 46, 22, "500", 22, "", "", "", "", "", "", "", ""], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
